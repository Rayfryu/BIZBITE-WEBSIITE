// Profanity Filter Service for Indonesian & School Context
// Automatically cleanses swear words, toxic slang, and abusive phrases with asterisks

export const DEFAULT_BANNED_WORDS = [
  'anjing',
  'babi',
  'bangsat',
  'bajingan',
  'tolol',
  'goblok',
  'idiot',
  'bego',
  'kampret',
  'kontol',
  'memek',
  'pantek',
  'ngentot',
  'perek',
  'tai',
  'tae',
  'sialan',
  'kunyuk',
  'setan',
  'iblis',
  'jancuk',
  'jancok',
  'asu',
  'bodoh',
  'fuck',
  'shit',
  'bitch',
  'bastard',
  'asshole',
  'cunt',
];

export interface ProfanityCheckResult {
  hasProfanity: boolean;
  cleanText: string;
  flaggedWords: string[];
}

export class ProfanityFilterService {
  private customWords: Set<string>;

  constructor(initialWords: string[] = DEFAULT_BANNED_WORDS) {
    this.customWords = new Set(initialWords.map((w) => w.toLowerCase()));
  }

  public getWords(): string[] {
    return Array.from(this.customWords);
  }

  public addWord(word: string): void {
    const trimmed = word.trim().toLowerCase();
    if (trimmed) {
      this.customWords.add(trimmed);
    }
  }

  public removeWord(word: string): void {
    this.customWords.delete(word.trim().toLowerCase());
  }

  public resetToDefault(): void {
    this.customWords = new Set(DEFAULT_BANNED_WORDS.map((w) => w.toLowerCase()));
  }

  public checkAndFilter(text: string): ProfanityCheckResult {
    if (!text || typeof text !== 'string') {
      return { hasProfanity: false, cleanText: '', flaggedWords: [] };
    }

    let clean = text;
    const flagged = new Set<string>();

    const sortedWords = Array.from(this.customWords).sort((a, b) => b.length - a.length);

    for (const badWord of sortedWords) {
      if (!badWord) continue;
      // Word boundary or common symbol separation regex
      const regex = new RegExp(`\\b${badWord}\\b|(?<=\\s|^)${badWord}(?=\\s|$|[.,!?])`, 'gi');

      if (regex.test(text)) {
        flagged.add(badWord);
        clean = clean.replace(regex, (match) => {
          if (match.length <= 2) return '*'.repeat(match.length);
          return match[0] + '*'.repeat(match.length - 2) + match[match.length - 1];
        });
      }
    }

    return {
      hasProfanity: flagged.size > 0,
      cleanText: clean,
      flaggedWords: Array.from(flagged),
    };
  }
}

export const profanityFilter = new ProfanityFilterService();
