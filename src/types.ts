export type CategoryId =
  | 'type'
  | 'hairstyle'
  | 'hairColor'
  | 'eyes'
  | 'clothing'
  | 'accessories'
  | 'abilities'
  | 'personality';

export interface TraitOption {
  id: string;
  name: string;
  shortDesc: string;
  swatchHex?: string;
  accentHex?: string;
  sampleVotes: number;
  aiHint: string;
}

export interface TraitCategory {
  id: CategoryId;
  label: string;
  shortLabel: string;
  description: string;
  stepNumber: string;
  options: TraitOption[];
}

export type VoteCounts = Record<CategoryId, Record<string, number>>;
export type SelectionMap = Record<CategoryId, string>;

export interface ActivityEntry {
  id: string;
  voterLabel: string;
  categoryId: CategoryId;
  categoryLabel: string;
  optionId: string;
  optionName: string;
  timestamp: string;
  action: 'cast' | 'changed' | 'batch';
}

export interface GameStage {
  name: string;
  setting: string;
  mechanicTwist: string;
}

export interface CharacterConcept {
  id: string;
  createdAt: string;
  sourceMode: 'community' | 'custom';
  creativeDirection: string;
  selections: SelectionMap;
  characterName: string;
  titleRole: string;
  tagline: string;
  backstory: string;
  appearanceSummary: string;
  personalityVoice: string;
  dialogueLines: string[];
  signatureAbilityName: string;
  signatureAbilityMechanics: string;
  gameTitle: string;
  genre: string;
  elevatorPitch: string;
  coreGameplayLoop: string[];
  visualDirection: string;
  audioDirection: string;
  stages: GameStage[];
  educationalHook: string;
  targetAudience: string;
}

export interface SharedLabState {
  votes: VoteCounts;
  voterRecords: Record<string, Partial<SelectionMap>>;
  totalUniqueVoters: number;
  totalVotesCast: number;
  activity: ActivityEntry[];
  concepts: CharacterConcept[];
  storageMode: 'supabase';
  storageNote: string;
  schemaReady: boolean;
  lastUpdated: string;
}

export type ClientView = 'campaign' | 'vote' | 'dashboard' | 'ai-studio';

export interface PublicLabState {
  votes: VoteCounts;
  totalUniqueVoters: number;
  totalVotesCast: number;
  activity: ActivityEntry[];
  concepts: CharacterConcept[];
  storageMode: 'supabase';
  storageNote: string;
  schemaReady: boolean;
  lastUpdated: string;
}
