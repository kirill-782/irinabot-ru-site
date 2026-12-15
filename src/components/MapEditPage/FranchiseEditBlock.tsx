import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@kokomi/react-semantic-toasts";
import { Button, DropdownProps, Form, Grid, Header, Icon, InputOnChangeData, Message, Modal } from "semantic-ui-react";
import { AppRuntimeSettingsContext, AuthContext, MapContext, RestContext } from "../../context";
import { Flags } from "../../models/rest/Flags";
import { Franchise } from "../../models/rest/Franchise";
import { convertErrorResponseToString } from "../../utils/ApiUtils";
import { runWithToast } from "../../utils/ToastUtils";

interface FranchiseEditBlockProps {
    flags?: Flags;
    onFranchiseChange?: () => void;
}

function FranchiseEditBlock({ flags, onFranchiseChange }: FranchiseEditBlockProps) {
    const { map } = useContext(MapContext);
    const { mapsApi } = useContext(RestContext);

    const { apiToken } = useContext(AuthContext).auth;

    const { language } = useContext(AppRuntimeSettingsContext);
    const lang = language.languageRepository;

    const canEditFranchise = apiToken.hasAuthority("FRANCHISE_EDIT");
    const canCreateFranchise = apiToken.hasAuthority("FRANCHISE_CREATE");
    const canCreateGlobalFranchise = canCreateFranchise && apiToken.hasAuthority("FRANCHISE_CREATE_GLOBAL");

    const [franchises, setFranchises] = useState<Franchise[]>([]);
    const [franchisesLoading, setFranchisesLoading] = useState(false);

    const [currentFranchiseId, setCurrentFranchiseId] = useState<number | undefined>();
    const [selectedFranchiseId, setSelectedFranchiseId] = useState<number | undefined>();
    const [isLead, setIsLead] = useState(false);

    const [actionLoading, setActionLoading] = useState(false);

    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [newFranchiseOwner, setNewFranchiseOwner] = useState("");
    const [createLoading, setCreateLoading] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);

    // После успешной мутации локальное состояние новее снапшота flags
    const franchiseStateSuperseded = useRef(false);

    const loadFranchises = useCallback(async () => {
        setFranchisesLoading(true);

        const result = await runWithToast(() => mapsApi.getFranchises(), {
            error: lang.franchiseEditBlockLoadError,
        });

        if (result.ok) setFranchises(result.value);

        setFranchisesLoading(false);

        return result;
    }, [mapsApi, lang.franchiseEditBlockLoadError]);

    useEffect(() => {
        void loadFranchises();
    }, [loadFranchises]);

    const flagsFranchiseId = flags?.franchiseId;
    const flagsIsLead = !!flags?.isLeadFranchiseMap;

    useEffect(() => {
        if (franchiseStateSuperseded.current) return;

        setCurrentFranchiseId(flagsFranchiseId);
        setSelectedFranchiseId(flagsFranchiseId);
        setIsLead(flagsIsLead);
    }, [flagsFranchiseId, flagsIsLead]);

    const dropdownOptions = useMemo(() => {
        const options = franchises
            .filter((franchise) => franchise.id !== undefined)
            .map((franchise) => ({
                key: franchise.id,
                value: franchise.id,
                text: franchise.owner ? `#${franchise.id} — ${franchise.owner}` : `#${franchise.id}`,
            }));

        // Франшиза карты может не входить в список франшиз текущего пользователя
        if (currentFranchiseId && !franchises.some((franchise) => franchise.id === currentFranchiseId))
            options.push({ key: currentFranchiseId, value: currentFranchiseId, text: `#${currentFranchiseId}` });

        return options;
    }, [franchises, currentFranchiseId]);

    const handleFranchiseSelect = (_: React.SyntheticEvent<HTMLElement>, data: DropdownProps) => {
        setSelectedFranchiseId(data.value ? Number(data.value) : undefined);
    };

    const saveFranchise = async () => {
        setActionLoading(true);

        if (selectedFranchiseId) {
            const result = await runWithToast(() => mapsApi.addMapToFranchise(selectedFranchiseId, map.id!!), {
                success: lang.franchiseEditBlockBindSuccess,
                error: lang.franchiseEditBlockBindError,
            });

            if (result.ok) {
                franchiseStateSuperseded.current = true;
                setCurrentFranchiseId(selectedFranchiseId);
                setIsLead(false);
                onFranchiseChange?.();
            }
        } else if (currentFranchiseId) {
            const result = await runWithToast(() => mapsApi.removeMapFromFranchise(currentFranchiseId, map.id!!), {
                success: lang.franchiseEditBlockUnbindSuccess,
                error: lang.franchiseEditBlockUnbindError,
            });

            if (result.ok) {
                franchiseStateSuperseded.current = true;
                if (result.value) setFranchises(result.value);
                setCurrentFranchiseId(undefined);
                setSelectedFranchiseId(undefined);
                setIsLead(false);
                onFranchiseChange?.();
            }
        }

        setActionLoading(false);
    };

    const makeLead = async () => {
        if (!currentFranchiseId) return;

        setActionLoading(true);

        const result = await runWithToast(() => mapsApi.setMapAsLead(currentFranchiseId, map.id!!), {
            success: lang.franchiseEditBlockLeadSuccess,
            error: lang.franchiseEditBlockLeadError,
        });

        if (result.ok) {
            franchiseStateSuperseded.current = true;
            if (result.value) setFranchises(result.value);
            setIsLead(true);
            onFranchiseChange?.();
        }

        setActionLoading(false);
    };

    const openCreateModal = () => {
        setNewFranchiseOwner("");
        setCreateError(null);
        setCreateModalOpen(true);
    };

    const closeCreateModal = () => {
        if (createLoading) return;
        setCreateModalOpen(false);
        setNewFranchiseOwner("");
        setCreateError(null);
    };

    const handleOwnerChange = (_: React.ChangeEvent<HTMLInputElement>, data: InputOnChangeData) => {
        setNewFranchiseOwner(data.value);
        if (createError) setCreateError(null);
    };

    const handleCreateFranchise = async () => {
        if (createLoading) return;

        setCreateLoading(true);
        setCreateError(null);

        try {
            const trimmedOwner = canCreateGlobalFranchise ? newFranchiseOwner.trim() : "";
            const payload = trimmedOwner ? { owner: trimmedOwner } : {};
            const created = await mapsApi.createFranchise(payload);

            const createdLabel =
                created.id !== undefined
                    ? created.owner
                        ? `#${created.id} — ${created.owner}`
                        : `#${created.id}`
                    : undefined;

            toast({
                title: lang.franchiseEditBlockCreateSuccess,
                description: createdLabel,
                type: "success",
            });

            const refreshResult = await loadFranchises();

            if (created.id !== undefined) {
                if (refreshResult.ok) {
                    const hasCreated = refreshResult.value.some((item) => item.id === created.id);
                    if (!hasCreated) {
                        setFranchises([...refreshResult.value, created]);
                    }
                } else {
                    setFranchises((prev) =>
                        prev.some((item) => item.id === created.id) ? prev : [...prev, created]
                    );
                }

                if (canEditFranchise) {
                    setSelectedFranchiseId(created.id);
                }
            }

            setCreateModalOpen(false);
            setNewFranchiseOwner("");
        } catch (error) {
            const errorMessage = convertErrorResponseToString(error);
            setCreateError(errorMessage);
            toast({
                title: lang.franchiseEditBlockCreateError,
                description: errorMessage,
                type: "error",
                time: 10000,
            });
        } finally {
            setCreateLoading(false);
        }
    };

    const handleCreateFormSubmit = () => {
        void handleCreateFranchise();
    };

    const dropdownValue = selectedFranchiseId ?? "";
    const saveDisabled =
        !canEditFranchise || actionLoading || createLoading || selectedFranchiseId === currentFranchiseId;
    const makeLeadDisabled =
        !canEditFranchise ||
        actionLoading ||
        createLoading ||
        !currentFranchiseId ||
        selectedFranchiseId !== currentFranchiseId ||
        isLead;
    const createButtonDisabled = actionLoading || createLoading;

    if (franchises.length === 0 && !currentFranchiseId && !canCreateFranchise) return null;

    return (
        <Grid.Row stretched>
            <Header>{lang.franchiseEditBlockFranchiseLabel}</Header>
            <Message info className="fluid">
                <p>{lang.franchiseEditBlockNotification}</p>
            </Message>
            <div>
                <Form>
                    <Form.Group widths="equal">
                        <Form.Dropdown
                            fluid
                            selection
                            clearable
                            selectOnBlur={false}
                            disabled={!canEditFranchise}
                            placeholder={lang.franchiseEditBlockFranchisePlaceholder}
                            options={dropdownOptions}
                            loading={franchisesLoading}
                            value={dropdownValue}
                            onChange={handleFranchiseSelect}
                        />
                    </Form.Group>
                </Form>
                {isLead && (
                    <Message positive>
                        <p>{lang.franchiseEditBlockIsLead}</p>
                    </Message>
                )}
                <Button loading={actionLoading} disabled={saveDisabled} onClick={saveFranchise} color="green">
                    <Icon name="save" />
                    {lang.save}
                </Button>
                <Button loading={actionLoading} disabled={makeLeadDisabled} onClick={makeLead}>
                    <Icon name="star" />
                    {lang.franchiseEditBlockMakeLead}
                </Button>
                {canCreateFranchise && (
                    <Button disabled={createButtonDisabled} onClick={openCreateModal} primary>
                        <Icon name="plus" />
                        {lang.franchiseEditBlockCreateButton}
                    </Button>
                )}
            </div>
            {canCreateFranchise && (
                <Modal closeIcon={!createLoading} onClose={closeCreateModal} open={createModalOpen} size="tiny">
                    <Modal.Header>{lang.franchiseEditBlockCreateModalHeader}</Modal.Header>
                    <Modal.Content>
                        <Form onSubmit={handleCreateFormSubmit}>
                            {canCreateGlobalFranchise && (
                                <Form.Input
                                    autoFocus
                                    disabled={createLoading}
                                    id="franchise-create-owner"
                                    label={lang.franchiseEditBlockCreateOwnerLabel}
                                    onChange={handleOwnerChange}
                                    placeholder={lang.franchiseEditBlockCreateOwnerPlaceholder}
                                    value={newFranchiseOwner}
                                />
                            )}
                            {!canCreateGlobalFranchise && <p>{lang.franchiseEditBlockCreateSelfDescription}</p>}
                            {createError && (
                                <Message negative>
                                    <p>{createError}</p>
                                </Message>
                            )}
                        </Form>
                    </Modal.Content>
                    <Modal.Actions>
                        <Button disabled={createLoading} onClick={closeCreateModal}>
                            {lang.cancel}
                        </Button>
                        <Button
                            disabled={createLoading}
                            loading={createLoading}
                            onClick={handleCreateFranchise}
                            primary
                        >
                            <Icon name="plus" />
                            {lang.create}
                        </Button>
                    </Modal.Actions>
                </Modal>
            )}
        </Grid.Row>
    );
}

export default FranchiseEditBlock;
