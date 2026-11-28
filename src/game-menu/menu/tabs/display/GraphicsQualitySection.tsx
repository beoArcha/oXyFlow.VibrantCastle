import React from "react";
import { Palette, Zap, Activity, Flame, Cpu, Layers } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  SettingToggleRow,
  SettingOptionCard,
  Paragraph,
  Text,
  Code,
} from "@ui";
import { useSettings } from "@context/SettingsContext";
import { useI18n } from "@context/I18nContext";
import type { TargetFps, AssetQuality, ParallaxQuality } from "@context";
import { cn } from "@lib/utils";

export interface GraphicsQualitySectionProps {
  readonly className?: string;
}

export const GraphicsQualitySection = ({
  className,
}: GraphicsQualitySectionProps = {}): React.ReactElement => {
  const { displaySettings, setDisplaySettings } = useSettings();
  const { t } = useI18n();

  const fpsTargets: ReadonlyArray<{
    fps: TargetFps;
    step: number;
    frameTime: string;
    multiplier: string;
  }> = [
      { fps: 30, step: 2, frameTime: "33.3ms", multiplier: "2.00x" },
      { fps: 60, step: 4, frameTime: "16.6ms", multiplier: "1.00x" },
      { fps: 90, step: 6, frameTime: "11.1ms", multiplier: "0.67x" },
      { fps: 120, step: 8, frameTime: "8.3ms", multiplier: "0.50x" },
    ];

  const assetQualities: ReadonlyArray<{
    id: AssetQuality;
    title: string;
    tierTag: string;
    descKey: string;
  }> = [
      {
        id: "low",
        title: t("assetQualityLow"),
        tierTag: "12-bit · 48 px",
        descKey: "assetQualityLowDesc",
      },
      {
        id: "mid",
        title: t("assetQualityMid"),
        tierTag: "RGB565 · 96 px",
        descKey: "assetQualityMidDesc",
      },
      {
        id: "high",
        title: t("assetQualityHigh"),
        tierTag: "Painted PNG",
        descKey: "assetQualityHighDesc",
      },
    ];

  const parallaxQualities: ReadonlyArray<{
    id: ParallaxQuality;
    title: string;
    desc: string;
  }> = [
    {
      id: "auto",
      title: t("parallaxQualityAuto"),
      desc: t("parallaxQualityAutoDesc"),
    },
    {
      id: "high",
      title: t("parallaxQualityHigh"),
      desc: t("parallaxQualityHighDesc"),
    },
    {
      id: "mid",
      title: t("parallaxQualityMid"),
      desc: t("parallaxQualityMidDesc"),
    },
    {
      id: "low",
      title: t("parallaxQualityLow"),
      desc: t("parallaxQualityLowDesc"),
    },
    {
      id: "simplified",
      title: t("parallaxQualitySimplified"),
      desc: t("parallaxQualitySimplifiedDesc"),
    },
    {
      id: "off",
      title: t("parallaxQualityOff"),
      desc: t("parallaxQualityOffDesc"),
    },
  ];

  const activeFps = displaySettings.targetFps || 60;
  const activeParallaxQuality: ParallaxQuality = displaySettings.parallaxQuality ?? "auto";

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <Card variant="subtle">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle icon={<Activity className="w-4 h-4 text-amber-400" />}>
              {t("targetFpsOption")}
            </CardTitle>
            <Badge variant="amber">
              <Code variant="plain" size="2xs" className="text-inherit">
                {activeFps} FPS
              </Code>
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {fpsTargets.map((item) => (
              <SettingOptionCard
                key={item.fps}
                id={`fps-target-${item.fps}`}
                selected={activeFps === item.fps}
                onSelect={() => setDisplaySettings({ targetFps: item.fps })}
                title={`${item.fps} FPS`}
                description={`${item.frameTime} • ${item.multiplier} dt`}
              />
            ))}
          </div>

          <div className="p-2.5 rounded-lg bg-black/40 border border-border-medium/50 text-xs text-stone-300 leading-relaxed">
            <Paragraph size="xs" className="text-amber-300/95">
              {activeFps === 30 && t("fps30Desc")}
              {activeFps === 60 && t("fps60Desc")}
              {activeFps === 90 && t("fps90Desc")}
              {activeFps === 120 && t("fps120Desc")}
            </Paragraph>
            <Paragraph size="2xs" variant="muted" className="mt-1">{t("fpsMultipliersDesc")}</Paragraph>
          </div>

          <SettingToggleRow
            id="fps-counter-toggle"
            icon={<Activity className="w-3.5 h-3.5" />}
            title={t("fpsCounterOption")}
            checked={!!displaySettings.showFpsCounter}
            onCheckedChange={(checked) => setDisplaySettings({ showFpsCounter: checked })}
          />
        </CardContent>
      </Card>

      <Card variant="subtle">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle icon={<Cpu className="w-4 h-4 text-amber-400" />}>
              {t("gpuAccelerationBadge")}
            </CardTitle>
            <Badge
              variant={displaySettings.hardwareAcceleration !== false ? "amber" : "stone"}
            >
              <Code variant="plain" size="2xs" className="text-inherit">
                {displaySettings.hardwareAcceleration !== false ? "GPU: ACTIVE" : "GPU: DISABLED"}
              </Code>
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <SettingToggleRow
            id="gpu-acceleration-toggle"
            icon={<Zap className="w-3.5 h-3.5" />}
            title={t("gpuAccelerationOption")}
            description={t("gpuAccelerationDesc")}
            checked={displaySettings.hardwareAcceleration !== false}
            onCheckedChange={(checked) => setDisplaySettings({ hardwareAcceleration: checked })}
          />
        </CardContent>
      </Card>

      <Card variant="subtle">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle icon={<Palette className="w-4 h-4 text-amber-400" />}>
              {t("assetQualityOption")}
            </CardTitle>
            <Badge variant="amber">
              <Code variant="plain" size="2xs" className="text-inherit">
                {assetQualities.find((item) => item.id === displaySettings.assetQuality)?.title}
              </Code>
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {assetQualities.map((item) => (
              <SettingOptionCard
                key={item.id}
                id={`asset-quality-${item.id}`}
                selected={displaySettings.assetQuality === item.id}
                onSelect={() => setDisplaySettings({ assetQuality: item.id })}
                title={item.title}
                badge={
                  <Code variant="plain" size="2xs" className="text-amber-400/90">
                    {item.tierTag}
                  </Code>
                }
                description={t(item.descKey)}
              />
            ))}
          </div>

          <div className="flex items-center gap-1 text-[11px] px-1">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <Text size="2xs" weight="medium" className="text-amber-400/90">{t("assetValenIdentity")}</Text>
          </div>
        </CardContent>
      </Card>

      <Card variant="subtle">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle icon={<Layers className="w-4 h-4 text-amber-400" />}>
              {t("parallaxQualityOption")}
            </CardTitle>
            <Badge variant="amber">
              <Code variant="plain" size="2xs" className="text-inherit">
                {parallaxQualities.find((item) => item.id === activeParallaxQuality)?.title}
              </Code>
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {parallaxQualities.map((item) => (
              <SettingOptionCard
                key={item.id}
                id={`parallax-quality-${item.id}`}
                selected={activeParallaxQuality === item.id}
                onSelect={() => setDisplaySettings({ parallaxQuality: item.id })}
                title={item.title}
                description={item.desc}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
