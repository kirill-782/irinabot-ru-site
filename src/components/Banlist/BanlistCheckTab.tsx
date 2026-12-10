import React, { useContext } from "react";
import { Button, Form, Header, Icon, Label, Message, Segment, Table } from "semantic-ui-react";
import { AppRuntimeSettingsContext } from "../../context";
import { useBanlistCheck } from "../../hooks/useBanlistCheck";
import { useBanlistSubject } from "../../hooks/useBanlistSubject";
import { formatExpire, subjectString } from "../../utils/BanlistUtils";
import BanlistActionText from "./BanlistActionText";
import BanlistSubjectFields from "./BanlistSubjectFields";

interface BanlistCheckTabProps {
    banlistId: number;
}

function BanlistCheckTab({ banlistId }: BanlistCheckTabProps) {
    const { language } = useContext(AppRuntimeSettingsContext);
    const t = language.getString;

    const subject = useBanlistSubject();

    const { result, isLoading, errorMessage, check } = useBanlistCheck(banlistId);

    const handleCheck = () => {
        const built = subject.buildSubject();

        return check({
            userId: built.matchUserId || "",
            pvpgnRealm: built.matchPvpgnRealm || "",
            pvpgnName: built.matchPvpgnName || "",
            ip: built.matchIpCidr || "",
            hardwareId: built.matchHardwareId || "",
        });
    };

    const restrictions = result?.restrictions || [];

    return (
        <div>
            <Segment>
                <Header as="h4">
                    {t("banlistCheckHeader")}
                    <Header.Subheader>{t("banlistCheckHint")}</Header.Subheader>
                </Header>
                <Form>
                    <BanlistSubjectFields
                        clearableRealm
                        ipLabel="IP"
                        ipPlaceholder="10.0.0.5"
                        subject={subject}
                    />
                </Form>
                <Button loading={isLoading} onClick={() => void handleCheck()} primary>
                    <Icon name="search" />
                    {t("banlistCheckButton")}
                </Button>
            </Segment>

            {errorMessage && <Message error>{errorMessage}</Message>}

            {result && (
                <Segment>
                    {restrictions.length === 0 ? (
                        <Message positive>
                            <Message.Header>{t("banlistCheckNoRestrictionsHeader")}</Message.Header>
                            <p>{t("banlistCheckNoRestrictionsText")}</p>
                        </Message>
                    ) : (
                        <>
                            <Message negative>
                                <Message.Header>
                                    {t("banlistCheckFoundHeader", { count: restrictions.length })}
                                </Message.Header>
                            </Message>
                            <Table basic="very" compact>
                                <Table.Header>
                                    <Table.Row>
                                        <Table.HeaderCell>{t("banlistSubjectHeader")}</Table.HeaderCell>
                                        <Table.HeaderCell>{t("banlistActionHeader")}</Table.HeaderCell>
                                        <Table.HeaderCell>{t("banlistReasonHeader")}</Table.HeaderCell>
                                        <Table.HeaderCell>{t("banlistCheckStatusHeader")}</Table.HeaderCell>
                                        <Table.HeaderCell>{t("banlistExpireHeader")}</Table.HeaderCell>
                                    </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                    {restrictions.map((entry) => {
                                        const computed = entry.computed;
                                        const pendingDeferred = !!computed?.pendingDeferred;

                                        return (
                                            <Table.Row key={entry.id}>
                                                <Table.Cell>
                                                    <code>{subjectString(entry.subject, t)}</code>
                                                </Table.Cell>
                                                <Table.Cell>
                                                    <BanlistActionText action={entry.action} />
                                                </Table.Cell>
                                                <Table.Cell>
                                                    <div>
                                                        {entry.reason || <i>{t("banlistNoReason")}</i>}
                                                    </div>
                                                    {entry.tag && (
                                                        <Label basic size="mini">
                                                            #{entry.tag}
                                                        </Label>
                                                    )}
                                                </Table.Cell>
                                                <Table.Cell>
                                                    {pendingDeferred ? (
                                                        <Label color="yellow" size="mini">
                                                            {t("banlistCheckStatusPendingDeferred")}
                                                        </Label>
                                                    ) : computed?.recentlyActivated ? (
                                                        <Label color="olive" size="mini">
                                                            {t("banlistCheckStatusRecentlyActivated")}
                                                        </Label>
                                                    ) : (
                                                        <Label color="green" size="mini">
                                                            {t("banlistCheckStatusActive")}
                                                        </Label>
                                                    )}
                                                </Table.Cell>
                                                <Table.Cell>
                                                    {pendingDeferred
                                                        ? "—"
                                                        : formatExpire(t, {
                                                              ...entry,
                                                              expireAt:
                                                                  computed?.effectiveExpireAt ??
                                                                  entry.expireAt,
                                                          })}
                                                </Table.Cell>
                                            </Table.Row>
                                        );
                                    })}
                                </Table.Body>
                            </Table>
                        </>
                    )}
                </Segment>
            )}
        </div>
    );
}

export default BanlistCheckTab;
