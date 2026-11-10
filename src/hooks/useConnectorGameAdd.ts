import { GHostWebSocket } from "./../services/GHostWebsocket";
import { ConnectorWebsocket } from "./../services/ConnectorWebsocket";
import { useEffect } from "react";
import { DEFAULT_CONTEXT_HEADER_CONSTANT, DEFAULT_UDP_ANSWER } from "../models/websocket/HeaderConstants";
import { ServerUDPAnswer } from "../models/websocket/ServerUDPAnswer";
import { sendGameToConnector, udpAnswerToAddGameParams } from "../utils/ConnectorGameAdd";

interface useConnectorGameAddOptions {
    ghostSocket: GHostWebSocket;
    connectorSocket: ConnectorWebsocket;
    linkCopyMode: boolean
}

// Добавляет в коннектор игру из ответа сокета на запрос входа (ClientRequestUDPGame).
// Игры из REST добавляет ConnectorAddButton через GET /v1/games/{id}.
export const useConnectorGameAdd = ({ ghostSocket, connectorSocket, linkCopyMode }: useConnectorGameAddOptions) => {

    useEffect(() => {
        const onUDPGameAddPackage = (data) => {
            if (
                data.detail.package.type === DEFAULT_UDP_ANSWER &&
                data.detail.package.context === DEFAULT_CONTEXT_HEADER_CONSTANT
            ) {
                const gameData = data.detail.package as ServerUDPAnswer;

                sendGameToConnector(udpAnswerToAddGameParams(gameData), connectorSocket, linkCopyMode);
            }
        };

        ghostSocket.addEventListener("package", onUDPGameAddPackage);

        return () => {
            ghostSocket.removeEventListener("package", onUDPGameAddPackage);
        };
    }, [ghostSocket, connectorSocket, linkCopyMode]);
};
