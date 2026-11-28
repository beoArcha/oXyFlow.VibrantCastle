import React from "react";
import { Swords, Wind } from "lucide-react";
import { Badge, IconText } from "@ui";
import { useI18n } from "@context/I18nContext";
import { useKeyboard, formatKeyLabel } from "@game-menu/controls";
import { PlayerId } from "@game/types";
import { HUDPanel } from "./components/common/HUDPanel";

/**
 * Single-player badge and attack/dash key reminders on the right HUD edge.
 * The audio-enable prompt lives only in the header (#top-audio-btn), so it is
 * not repeated here (VC-194).
 */
export const HUDControlsHint: React.FC = React.memo(() => {
  const { t } = useI18n();
  const { bindings } = useKeyboard(PlayerId.Player1);

  const meleeKey = bindings.action1?.[0]
    ? formatKeyLabel(bindings.action1[0], t("spaceKey"))
    : "J";

  const dashKey = bindings.action2?.[0]
    ? formatKeyLabel(bindings.action2[0], t("spaceKey"))
    : "L";

  return (
    <div className="flex flex-col items-end gap-2">
      <HUDPanel
        borderColor="border-amber-900/40"
        padding="none"
        className="hidden md:flex items-center gap-2 px-3 py-2"
      >
        <Badge variant="amber" icon={<Swords size={12} />}>
          {t("singlePlayerMode")}
        </Badge>
      </HUDPanel>

      <HUDPanel
        variant="subtle"
        padding="none"
        className="hidden md:flex flex-col gap-2 p-2.5 max-w-[170px] text-[11px] text-stone-400"
      >
        <IconText
          as="div"
          weight="bold"
          variant="primary"
          size="2xs"
          icon={<Swords size={12} />}
        >
          {t("meleeAttack")}: [{meleeKey}]
        </IconText>
        <IconText
          as="div"
          weight="bold"
          variant="default"
          size="2xs"
          icon={<Wind size={12} className="text-cyan-400" />}
        >
          {t("dashAction")}: [{dashKey}]
        </IconText>
      </HUDPanel>
    </div>
  );
});

HUDControlsHint.displayName = "HUDControlsHint";
export default HUDControlsHint;
