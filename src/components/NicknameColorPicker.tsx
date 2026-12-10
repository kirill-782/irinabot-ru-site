import React, { memo, useContext, useState } from "react";
import { Form, Segment } from "semantic-ui-react";
import { CustomPicker } from "react-color";
import { Hue, Saturation } from "react-color/lib/components/common";
import { AppRuntimeSettingsContext } from "../context";
import WarcraftIIIText from "./WarcraftIIIText";
import "./NicknameColorPicker.scss";

interface RGB {
    r: number;
    g: number;
    b: number;
}

interface HSV {
    h: number;
    s: number;
    v: number;
}

interface PaletteProps {
    color: string | HSV;
    onChange: (selection: { hex: string; hsv: HSV }) => void;
}

const NicknameColorPalette: React.ComponentType<PaletteProps> = CustomPicker(({ hsl, hsv, onChange }) => (
    <div className="nickname-color-picker__palette" aria-hidden="true">
        <div className="nickname-color-picker__saturation">
            <Saturation hsl={hsl} hsv={hsv} onChange={onChange} />
        </div>
        <div className="nickname-color-picker__hue">
            <Hue hsl={hsl} onChange={onChange} />
        </div>
    </div>
));

function rgbToHex({ r, g, b }: RGB): string {
    return "#" + [r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("");
}

function parseRawColor(input: string): string | undefined {
    const value = input.trim();
    const hex = value.match(/^#?([\da-f]{6})$/i);
    if (hex) return "#" + hex[1].toLowerCase();

    const rgb = value.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
    if (!rgb) return undefined;

    const [r, g, b] = rgb.slice(1).map(Number);
    if (r > 255 || g > 255 || b > 255) return undefined;

    return rgbToHex({ r, g, b });
}

interface NicknameColorPickerProps {
    nickname: string;
    onColorChanged: (color: number) => void;
    disabled?: boolean;
    defaultColor?: RGB;
}

function NicknameColorPicker({ nickname, onColorChanged, defaultColor, disabled }: NicknameColorPickerProps) {
    const { language } = useContext(AppRuntimeSettingsContext);
    const lang = language.languageRepository;
    const [selection, setSelection] = useState<{ hex: string; paletteColor: string | HSV }>(() => {
        if (!defaultColor) return undefined;

        const hex = rgbToHex(defaultColor);
        return { hex, paletteColor: hex };
    });
    const [rawInput, setRawInput] = useState<string>();
    const rawValue = rawInput ?? selection?.hex ?? "";
    const validColor = parseRawColor(rawValue);
    const invalid = rawValue.length > 0 && !validColor;

    return (
        <>
            <Form.Field disabled={disabled}>
                <label htmlFor="nickname-color-raw">{lang.nicknameColorPickerSelectColor} (HEX / RGB)</label>
                <div className="nickname-color-picker__panel">
                    <NicknameColorPalette
                        color={selection?.paletteColor ?? "#3584cc"}
                        onChange={({ hex, hsv }) => {
                            if (disabled) return;

                            setSelection({ hex, paletteColor: hsv });
                            setRawInput(undefined);
                        }}
                    />
                    <Form.Field error={invalid} className="nickname-color-picker__raw">
                        <input
                            id="nickname-color-raw"
                            type="text"
                            placeholder="#3584cc / rgb(53, 132, 204)"
                            value={rawValue}
                            disabled={disabled}
                            spellCheck={false}
                            autoComplete="off"
                            aria-invalid={invalid}
                            aria-describedby={invalid ? "nickname-color-error" : undefined}
                            onChange={(event) => {
                                const value = event.currentTarget.value;
                                setRawInput(value);
                                const hex = parseRawColor(value);
                                if (hex) setSelection({ hex, paletteColor: hex });
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") event.preventDefault();
                            }}
                        />
                        {invalid && (
                            <span id="nickname-color-error" className="nickname-color-picker__error">
                                {lang.nicknameColorPickerInvalidColor}
                            </span>
                        )}
                    </Form.Field>
                </div>
            </Form.Field>
            <Form.Field disabled={disabled}>
                <label>{lang.nicknameColorPickerPreview}</label>
                <Segment>
                    <WarcraftIIIText>
                        {(selection ? "|cFF" + selection.hex.slice(1) : "") + nickname}
                    </WarcraftIIIText>
                </Segment>
            </Form.Field>

            <Form.Button
                type="button"
                disabled={disabled || !validColor}
                color="green"
                onClick={() => {
                    if (validColor) onColorChanged(parseInt(validColor.slice(1), 16));
                }}
            >
                {lang.nicknameColorPickerSaveColor}
            </Form.Button>
        </>
    );
}

export default memo(NicknameColorPicker);
