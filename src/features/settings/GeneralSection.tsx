import type { ImageFormat } from "../../api/types";
import { FolderField } from "./FolderField";
import { SettingRow, settingIds } from "./SettingRow";
import { SettingsSection, type SectionProps } from "./SettingsSection";
import { TEXT_DEBOUNCE_MS } from "./useSettings";
import { previewFilename } from "./validation";

const FORMAT_OPTIONS: { value: ImageFormat; label: string }[] = [
  { value: "png", label: "PNG (lossless)" },
  { value: "jpg", label: "JPG" },
  { value: "webp", label: "WebP" },
];

export function GeneralSection({ settings, errors, patch }: SectionProps) {
  const { general } = settings;
  const folderId = "general-save-directory";
  const patternId = "general-filename-pattern";
  const formatId = "general-format";
  const qualityId = "general-quality";
  const folderIds = settingIds(folderId);
  const patternIds = settingIds(patternId);
  const qualityIds = settingIds(qualityId);
  const lossless = general.format === "png";

  return (
    <SettingsSection title="General" description="Where captures are saved and how they are named.">
      <SettingRow
        controlId={folderId}
        label="Save directory"
        description="New captures are written to this folder."
        error={errors["general.saveDirectory"]}
      >
        <FolderField
          id={folderId}
          value={general.saveDirectory}
          invalid={Boolean(errors["general.saveDirectory"])}
          describedBy={folderIds.describedBy}
          onChange={(saveDirectory) => patch("general", { saveDirectory })}
        />
      </SettingRow>

      <SettingRow
        controlId={patternId}
        label="Filename pattern"
        description={`Tokens: {date}, {time}, {n}. Example: ${previewFilename(general.filenamePattern, general.format)}`}
        error={errors["general.filenamePattern"]}
      >
        <input
          id={patternId}
          className="input"
          value={general.filenamePattern}
          aria-invalid={Boolean(errors["general.filenamePattern"])}
          aria-describedby={patternIds.describedBy}
          spellCheck={false}
          onChange={(event) =>
            patch("general", { filenamePattern: event.currentTarget.value }, TEXT_DEBOUNCE_MS)
          }
        />
      </SettingRow>

      <SettingRow controlId={formatId} label="Image format" description="Format used for new captures.">
        <select
          id={formatId}
          className="select"
          value={general.format}
          onChange={(event) => patch("general", { format: event.currentTarget.value as ImageFormat })}
        >
          {FORMAT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </SettingRow>

      <SettingRow
        controlId={qualityId}
        label="Quality"
        description={lossless ? "Not used for PNG." : "Compression quality for JPG and WebP."}
        error={errors["general.quality"]}
      >
        <div className="range-field">
          <input
            id={qualityId}
            type="range"
            min={1}
            max={100}
            step={1}
            value={general.quality}
            disabled={lossless}
            aria-describedby={qualityIds.describedBy}
            aria-invalid={Boolean(errors["general.quality"])}
            onChange={(event) => patch("general", { quality: event.currentTarget.valueAsNumber })}
          />
          <output htmlFor={qualityId}>{general.quality}</output>
        </div>
      </SettingRow>
    </SettingsSection>
  );
}
