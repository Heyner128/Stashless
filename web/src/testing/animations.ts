import { MATERIAL_ANIMATIONS } from '@angular/material/core';

/** Material without animations: dialogs open and close at once, so tests needn't wait. */
export const NO_ANIMATIONS = { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } };
