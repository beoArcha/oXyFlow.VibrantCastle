import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test";
import React, { useState } from "react";
import { setupDomEnvironment, cleanupDom, renderIntoDom } from "@test-utils";
import { Tabs } from "../tabs";

describe("Tabs Primitive Unit Tests (AAA)", () => {
  beforeEach(() => {
    setupDomEnvironment();
  });

  afterEach(async () => {
    await cleanupDom();
  });

  const tabItems = [
    { id: "spells", label: "Grimoire Spells" },
    { id: "gear", label: "Relic Gear" },
    { id: "beasts", label: "Bestiary", disabled: true },
  ];

  it("should render tabs list from items array and highlight active tab", async () => {
    // Arrange & Act
    const { container } = await renderIntoDom(
      <Tabs items={tabItems} activeId="gear" onChange={() => {}} />,
      { mode: "none" }
    );
    const tabs = container.querySelectorAll("[role='tab']");

    // Assert
    expect(tabs.length).toBe(3);
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(tabs[0].getAttribute("aria-selected")).toBe("false");
    expect(tabs[2].hasAttribute("disabled")).toBe(true);
  });

  it("should trigger onChange when clicking an inactive tab", async () => {
    // Arrange
    const handleChange = mock((_id: string) => {});
    const { container } = await renderIntoDom(
      <Tabs items={tabItems} activeId="spells" onChange={handleChange} />,
      { mode: "none" }
    );
    const gearTab = container.querySelectorAll("[role='tab']")[1] as HTMLButtonElement;

    // Act
    gearTab.click();

    // Assert
    expect(handleChange).toHaveBeenCalledWith("gear");
  });

  it("should render compound tabs with content panel", async () => {
    // Arrange & Act
    const { container } = await renderIntoDom(
      <Tabs defaultValue="overview">
        <Tabs.List>
          <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
          <Tabs.Trigger value="details">Details</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="overview">Overview Panel Content</Tabs.Content>
        <Tabs.Content value="details">Details Panel Content</Tabs.Content>
      </Tabs>,
      { mode: "none" }
    );
    const panel = container.querySelector("[role='tabpanel']");

    // Assert
    expect(panel).not.toBeNull();
    expect(panel?.textContent).toBe("Overview Panel Content");
  });

  it("renders flex-nowrap and overflow-x-auto when wrap={false}", async () => {
    const { container } = await renderIntoDom(
      <Tabs items={tabItems} activeId="spells" onChange={() => {}} wrap={false} />,
      { mode: "none" }
    );
    const tablist = container.querySelector("[role='tablist']") as HTMLElement;

    expect(tablist).not.toBeNull();
    expect(tablist.className).toContain("flex-nowrap");
    expect(tablist.className).toContain("overflow-x-auto");
    expect(tablist.className).not.toContain("flex-wrap");
  });

  it("renders flex-nowrap in compound mode when wrap={false}", async () => {
    const { container } = await renderIntoDom(
      <Tabs defaultValue="overview" wrap={false}>
        <Tabs.List>
          <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
          <Tabs.Trigger value="details">Details</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="overview">Overview</Tabs.Content>
      </Tabs>,
      { mode: "none" }
    );
    const tablist = container.querySelector("[role='tablist']") as HTMLElement;

    expect(tablist.className).toContain("flex-nowrap");
    expect(tablist.className).toContain("overflow-x-auto");
  });

  it("should switch between items mode, controlled compound mode, and uncontrolled compound mode across renders without hook-order errors", async () => {
    // Arrange
    type Mode = "items" | "controlled" | "uncontrolled";
    const ModeSwitcher = () => {
      const [mode, setMode] = useState<Mode>("items");
      const [controlledVal, setControlledVal] = useState("details");

      return (
        <div>
          <button type="button" data-testid="to-controlled" onClick={() => setMode("controlled")}>
            controlled
          </button>
          <button type="button" data-testid="to-uncontrolled" onClick={() => setMode("uncontrolled")}>
            uncontrolled
          </button>
          <button type="button" data-testid="to-items" onClick={() => setMode("items")}>
            items
          </button>
          {mode === "items" ? (
            <Tabs items={tabItems} activeId="gear" onChange={() => {}} />
          ) : (
            <Tabs
              value={mode === "controlled" ? controlledVal : undefined}
              defaultValue="overview"
              onValueChange={mode === "controlled" ? setControlledVal : undefined}
            >
              <Tabs.List>
                <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
                <Tabs.Trigger value="details">Details</Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content value="overview">Overview Panel Content</Tabs.Content>
              <Tabs.Content value="details">Details Panel Content</Tabs.Content>
            </Tabs>
          )}
        </div>
      );
    };

    const { container, click } = await renderIntoDom(<ModeSwitcher />, { mode: "none" });
    const toControlled = container.querySelector("[data-testid='to-controlled']") as HTMLButtonElement;
    const toUncontrolled = container.querySelector("[data-testid='to-uncontrolled']") as HTMLButtonElement;
    const toItems = container.querySelector("[data-testid='to-items']") as HTMLButtonElement;

    // Act & Assert: items -> controlled compound
    await click(toControlled);
    expect(container.querySelector("[role='tabpanel']")?.textContent).toBe("Details Panel Content");

    // Act & Assert: controlled compound -> uncontrolled compound
    await click(toUncontrolled);
    expect(container.querySelector("[role='tabpanel']")?.textContent).toBe("Overview Panel Content");
    const detailsTab = container.querySelectorAll("[role='tab']")[1] as HTMLButtonElement;
    await click(detailsTab);
    expect(container.querySelector("[role='tabpanel']")?.textContent).toBe("Details Panel Content");

    // Act & Assert: uncontrolled compound -> items
    await click(toItems);
    const legacyTabs = container.querySelectorAll("[role='tab']");
    expect(legacyTabs.length).toBe(3);
    expect(legacyTabs[1].getAttribute("aria-selected")).toBe("true");
  });

  it("should ignore defaultValue changes after initial render in uncontrolled compound mode", async () => {
    // Arrange
    const DefaultValueSwitcher = () => {
      const [initialTab, setInitialTab] = useState("a");

      return (
        <div>
          <button type="button" data-testid="change-default" onClick={() => setInitialTab("b")}>
            change default
          </button>
          <Tabs defaultValue={initialTab}>
            <Tabs.List>
              <Tabs.Trigger value="a">Tab A</Tabs.Trigger>
              <Tabs.Trigger value="b">Tab B</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="a">Panel A</Tabs.Content>
            <Tabs.Content value="b">Panel B</Tabs.Content>
          </Tabs>
        </div>
      );
    };

    const { container, click } = await renderIntoDom(<DefaultValueSwitcher />, { mode: "none" });
    const changeDefaultBtn = container.querySelector("[data-testid='change-default']") as HTMLButtonElement;
    const tabB = container.querySelectorAll("[role='tab']")[1] as HTMLButtonElement;

    // Act & Assert: changing defaultValue from "a" to "b" keeps selection on "a"
    await click(changeDefaultBtn);
    expect(container.querySelector("[role='tabpanel']")?.textContent).toBe("Panel A");

    // Act & Assert: clicking tab "b" updates selection to "b"
    await click(tabB);
    expect(container.querySelector("[role='tabpanel']")?.textContent).toBe("Panel B");
  });
});
