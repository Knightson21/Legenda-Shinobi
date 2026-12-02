import type { ElementType } from '../../game/types';

export interface ElementHdGrade {
  rimColor: string;
  glowColor: string;
  scrimFrom: string;
  scrimTo: string;
  borderAccent: string;
  chakraWash: string;
}

/**
 * Elemental color-grade scrim & rim lighting palette used by Battle Arena
 * dramatic focus vignettes and Sakuga elemental showcases.
 */
export const ELEMENT_HD_GRADE: Record<ElementType, ElementHdGrade> = {
  angin: {
    rimColor: '#5EEAD4',
    glowColor: '#10B981',
    scrimFrom: 'rgba(16, 185, 129, 0.28)',
    scrimTo: 'rgba(6, 78, 59, 0.55)',
    borderAccent: '#10B981',
    chakraWash: 'rgba(45, 212, 191, 0.16)',
  },
  api: {
    rimColor: '#FDBA74',
    glowColor: '#EA580C',
    scrimFrom: 'rgba(234, 88, 12, 0.32)',
    scrimTo: 'rgba(124, 45, 18, 0.56)',
    borderAccent: '#EA580C',
    chakraWash: 'rgba(249, 115, 22, 0.18)',
  },
  petir: {
    rimColor: '#FEF08A',
    glowColor: '#EAB308',
    scrimFrom: 'rgba(234, 179, 8, 0.30)',
    scrimTo: 'rgba(113, 63, 18, 0.54)',
    borderAccent: '#EAB308',
    chakraWash: 'rgba(250, 204, 21, 0.18)',
  },
  air: {
    rimColor: '#7DD3FC',
    glowColor: '#0284C7',
    scrimFrom: 'rgba(2, 132, 199, 0.32)',
    scrimTo: 'rgba(12, 74, 110, 0.56)',
    borderAccent: '#0284C7',
    chakraWash: 'rgba(56, 189, 248, 0.18)',
  },
  tanah: {
    rimColor: '#FDE68A',
    glowColor: '#B45309',
    scrimFrom: 'rgba(180, 83, 9, 0.30)',
    scrimTo: 'rgba(120, 53, 15, 0.56)',
    borderAccent: '#D97706',
    chakraWash: 'rgba(217, 119, 6, 0.16)',
  },
};
