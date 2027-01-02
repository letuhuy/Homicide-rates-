import claimsJson from '../data/commons/homicide-claims.json';
import atomsJson from '../data/commons/homicide-atoms.json';
import hypothesesJson from '../data/commons/homicide-hypotheses.json';
import modelsJson from '../data/commons/homicide-models.json';
import historyJson from '../data/commons/homicide-history.json';
import {
  CommonsEssayConfig,
  CompetingHypothesis,
  EmpiricalAtom,
  ProposedModel,
  ReviewHistoryEntry,
  ScientificClaim,
} from './types';

export const HOMICIDE_COMMONS_CONFIG: CommonsEssayConfig = {
  essayId: 'social-tectonics-homicide',
  essayTitle: 'Why Do Homicide Rates Rise and Fall?',
  domain: 'Social Tectonics',
  repoOwner: 'letuhuy',
  repoName: 'Homicide-rates-',
  discussionsPath: 'discussions',
  dataDirectoryPath: 'src/data/commons/',
};

export const HOMICIDE_CLAIMS = claimsJson as ScientificClaim[];
export const HOMICIDE_ATOMS = atomsJson as EmpiricalAtom[];
export const HOMICIDE_HYPOTHESES = hypothesesJson as CompetingHypothesis[];
export const HOMICIDE_MODELS = modelsJson as ProposedModel[];
export const HOMICIDE_HISTORY = historyJson as ReviewHistoryEntry[];
