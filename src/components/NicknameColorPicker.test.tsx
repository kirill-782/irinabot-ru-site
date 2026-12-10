import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Form } from "semantic-ui-react";
import { AppRuntimeSettingsContext, AppRuntimeSettingsContextType } from "../context";
import { LanguageData } from "../localization/Lang";
import NicknameColorPicker from "./NicknameColorPicker";

function renderPicker(props: Partial<React.ComponentProps<typeof NicknameColorPicker>> = {}) {
    const onColorChanged = jest.fn();
    const context = {
        language: { languageRepository: LanguageData },
    } as AppRuntimeSettingsContextType;
    const view = render(
        <AppRuntimeSettingsContext.Provider value={context}>
            <Form>
                <NicknameColorPicker nickname="Player" onColorChanged={onColorChanged} {...props} />
            </Form>
        </AppRuntimeSettingsContext.Provider>
    );

    return {
        ...view,
        onColorChanged,
        input: screen.getByRole<HTMLInputElement>("textbox", { name: /HEX \/ RGB/ }),
        save: screen.getByRole<HTMLButtonElement>("button", { name: LanguageData.nicknameColorPickerSaveColor }),
    };
}

test.each([
    ["#Ab00Fe", 0xab00fe, "rgb(171, 0, 254)"],
    ["rgb(0, 128, 255)", 0x0080ff, "rgb(0, 128, 255)"],
    ["000000", 0, "rgb(0, 0, 0)"],
])("previews and saves the exact value of %s", (value, color, preview) => {
    const { input, save, onColorChanged } = renderPicker();
    expect(save.disabled).toBe(true);

    fireEvent.change(input, { target: { value } });
    expect(screen.getByText("Player").style.color).toBe(preview);
    fireEvent.click(save);
    expect(onColorChanged).toHaveBeenCalledWith(color);
});

test("keeps the previous preview and blocks saving an invalid draft", () => {
    const { input, save, onColorChanged } = renderPicker({ defaultColor: { r: 0, g: 128, b: 255 } });
    expect(input.value).toBe("#0080ff");

    fireEvent.change(input, { target: { value: "rgb(256, 128, 255)" } });
    expect(screen.getByText("Player").style.color).toBe("rgb(0, 128, 255)");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(save.disabled).toBe(true);
    fireEvent.click(save);
    expect(onColorChanged).not.toHaveBeenCalled();
});

test("updates the raw input when choosing black on the palette", () => {
    const { container, input, save, onColorChanged } = renderPicker();
    const saturation = container.querySelector(".nickname-color-picker__saturation > div");
    jest.spyOn(saturation, "getBoundingClientRect").mockReturnValue({
        ...saturation.getBoundingClientRect(),
        width: 100,
        height: 100,
    });

    fireEvent.touchStart(saturation, { touches: [{ pageX: 100, pageY: 100 }] });
    expect(input.value).toBe("#000000");
    fireEvent.click(save);
    expect(onColorChanged).toHaveBeenCalledWith(0);
});
