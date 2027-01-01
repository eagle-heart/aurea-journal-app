export interface Journal {
  id: string;
  name: string;
  emoji: string;
  createdAt: string;
  updatedAt: string;
}

export type JournalInput = Pick<Journal, "name" | "emoji">;
export type JournalChanges = JournalInput & Pick<Journal, "updatedAt">;

export const JOURNAL_NAME_MAX_CODE_POINTS = 80;
export const JOURNAL_EMOJI_MAX_CODE_POINTS = 64;

export function normalizeJournalName(name: string): string {
  return name.trim();
}

export function validateJournalName(name: string): string | undefined {
  const normalized = normalizeJournalName(name);
  const length = [...normalized].length;
  if (length === 0) return "required";
  if (length > JOURNAL_NAME_MAX_CODE_POINTS) return "tooLong";
  if (/[\r\n]/u.test(normalized)) return "singleLine";
  if (/[\p{Cc}\p{Cf}]/u.test(normalized)) return "controlCharacter";
  return undefined;
}

export function validateJournalEmoji(emoji: string): string | undefined {
  if (!emoji || !emoji.trim()) return "required";
  if ([...emoji].length > JOURNAL_EMOJI_MAX_CODE_POINTS) return "tooLong";
  if (/[\r\n\p{Cc}]/u.test(emoji)) return "invalid";
  const graphemes = [
    ...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
      emoji,
    ),
  ];
  if (
    graphemes.length !== 1 ||
    !/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(emoji)
  ) {
    return "invalid";
  }
  return undefined;
}

export function validateJournalInput(
  input: JournalInput,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const nameError = validateJournalName(input.name);
  const emojiError = validateJournalEmoji(input.emoji);
  if (nameError) errors["name"] = nameError;
  if (emojiError) errors["emoji"] = emojiError;
  return errors;
}
