export enum JLPTLevel {
  N5 = "N5",
  N4 = "N4",
  N3 = "N3",
  N2 = "N2",
  N1 = "N1"
}

export interface VocabularyWord {
  word: string;
  hiragana: string;
  romaji: string;
  meaning: string;
  exampleJP: string;
  exampleCN: string;
}

export interface Story {
  title: string;
  contentJP: string;
  contentCN: string;
  vocabulary: {
    word: string;
    reading: string;
    meaning: string;
  }[];
  grammarPoints: {
    pattern: string;
    explanation: string;
  }[];
}

export interface ListeningChallenge {
  scenario: string;
  scriptJP: string;
  questionCN: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface GrammarPoint {
  pattern: string;
  meaning: string;
  explanation: string;
  exampleJP: string;
  exampleCN: string;
}

export interface AppState {
  level: JLPTLevel;
  xp: number;
}

export const LISTENING_SCENARIOS = [
  "日常对话 (Daily Conversation)",
  "新闻播报 (News Broadcast)",
  "旅游问答 (Travel Q&A)",
  "便利店购物 (Convenience Store)",
  "餐厅点餐 (Restaurant)",
  "车站指路 (Train Station)",
  "学校生活 (School Life)",
  "职场沟通 (Workplace)",
  "天气预报 (Weather Forecast)",
  "紧急求助 (Emergency)"
];