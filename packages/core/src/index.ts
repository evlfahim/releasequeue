export const CORE_VERSION = '0.1.0';

export interface ShipNote {
  summary: string;
  changes: string[];
  risks: string[];
  rollback: string;
  nextAction: string;
}

export function createEmptyShipNote(): ShipNote {
  return {
    summary: '',
    changes: [],
    risks: [],
    rollback: '',
    nextAction: '',
  };
}
