import React, { useEffect, useState } from "react";
import {
    AppRuntimeSettingsContext,
    AuthAction,
    AuthContext,
    AuthData,
    FeatureFlagContext,
    SelectUserFunctionHolder,
    WebsocketContext,
} from "./context";
import "@kokomi/react-semantic-toasts/styles/react-semantic-alert.css";

import "./components/Slider.scss";
import "./components/customIcons.scss";
import { useGHostSocket } from "./hooks/useGHostSocket";
import { useWebsocketAuth } from "./hooks/useWebsocketAuth";
import { useConnectorSocket } from "./hooks/useConnectorSocket";
import { useConnectorGameAdd } from "./hooks/useConnectorGameAdd";
import RegisterAccountModal from "./components/Modal/RegisterAccountModal";
import { CONNECTOR_WEBSOCKET_ENDPOINT, WEBSOCKET_ENDPOINT } from "./config/ApplicationConfig";

import AfterContextApp from "./AfterContextApp";
import SiteOnlineStatsProvider from "./components/SiteOnlineStatsProvider";
import RouteList from "./components/RouteList";
import { getLocale } from "./utils/LocaleUtils";

import { loadTheme } from "./utils/Theme";
import SitePrepareLoader from "./components/SitePrepareLoader";
import { useLanguage } from "./hooks/useLanguage";
import { Header } from "semantic-ui-react";
import { useLinkAlternate } from "./hooks/useLinkAlternate";
import { FeatureFlagData, FeatureFlagRepository } from "./config/FeatureFlags";
import { importFeatureFlags } from "./utils/FeatureFlagUtils";

function App() {
    const [ghostSocket, isGHostSocketConnected] = useGHostSocket({
        url: WEBSOCKET_ENDPOINT,
    });

    const [connectorSocket, isConnectorSocketConnected] = useConnectorSocket({
        url: CONNECTOR_WEBSOCKET_ENDPOINT,
    });
    const [gameListLocked, setGameListLocked] = useState(false);
    const [linkCopyMode, setLinkCopyMode] = useState(localStorage.getItem("linkCopyMode") === "1");

    useEffect(() => {
        localStorage.setItem("linkCopyMode", linkCopyMode ? "1" : "0");
    }, [linkCopyMode]);

    const [authState, authDispatcher, needRegisterModal] = useWebsocketAuth({
        ghostSocket,
    });

    useConnectorGameAdd({ ghostSocket, connectorSocket, linkCopyMode });

    const [selectUser, setSelectUser] = useState<SelectUserFunctionHolder>({
        selectUser: () => {},
    });

    const [selectLanguage, pushLanguageData, getString, currentLocale, data] = useLanguage();

    const [featureFlags, setFeatureFlags] = useState<FeatureFlagRepository>(FeatureFlagData);

    // Фиксики останутся пока не загрузятся стили, языки и фичафлаги

    const [dynamicImportReady, setDynamicImportReady] = useState(false);
    const [dynamicImportError, setDynamicImportError] = useState("");

    useEffect(() => {
        const theme = new Promise((resolve, reject) => {
            loadTheme().finally(() => {
                resolve(undefined);
            });
        });
        const locale = getLocale();
        document.documentElement.lang = locale;

        const featureFlagsLoad = importFeatureFlags()
            .then(setFeatureFlags)
            .catch((e) => {
                console.error(e);
            });

        Promise.allSettled([theme, selectLanguage(locale), featureFlagsLoad]).then((e) => {
            if (e[0].status === "rejected") {
                setDynamicImportError("Load theme error: " + JSON.stringify(e[0]));
                return;
            }

            // Ignore language and feature flags promise results: If they are rejected,
            // the built-in language pack and feature flags will be used
            setDynamicImportReady(true);
        });
    }, []);

    useLinkAlternate();

    if (dynamicImportError) {
        return <Header>{dynamicImportError}</Header>;
    }

    if (!dynamicImportReady) {
        return <SitePrepareLoader noWait />;
    }

    return (
        <FeatureFlagContext.Provider value={featureFlags}>
            <WebsocketContext.Provider
                value={{
                    ghostSocket,
                    isGHostSocketConnected,
                    connectorSocket,
                    isConnectorSocketConnected,
                }}
            >
                <AppRuntimeSettingsContext.Provider
                    value={{
                        linkCopyMode: { copy: linkCopyMode, setCopy: setLinkCopyMode },
                        gameList: { locked: gameListLocked, setLocked: setGameListLocked },
                        chat: {
                            selectUser,
                            setSelectUser,
                        },
                        language: {
                            selectLanguage,
                            getString,
                            currentLocale,
                            languageRepository: data,
                        },
                    }}
                >
                    <AuthContext.Provider
                        value={{
                            auth: authState as AuthData,
                            dispatchAuth: authDispatcher as React.Dispatch<AuthAction>,
                        }}
                    >
                        <SiteOnlineStatsProvider ghostSocket={ghostSocket}>
                            <AfterContextApp>
                                <RouteList />
                                <RegisterAccountModal
                                    open={needRegisterModal}
                                    onApprove={() => {
                                        authDispatcher({ action: "setForce", payload: true });
                                    }}
                                    onReject={() => {
                                        authDispatcher({ action: "clearCredentials" });
                                    }}
                                ></RegisterAccountModal>
                            </AfterContextApp>
                        </SiteOnlineStatsProvider>
                    </AuthContext.Provider>
                </AppRuntimeSettingsContext.Provider>
            </WebsocketContext.Provider>
        </FeatureFlagContext.Provider>
    );
}

export default App;
