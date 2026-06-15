import { CanDeactivateFn } from '@angular/router';

export const UNSAVED_CHANGES_MESSAGE =
  'You have unsaved changes. If you leave now, your changes will be lost.';

export interface CanWarnUnsavedChanges {
  hasUnsavedChanges: () => boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<CanWarnUnsavedChanges> = (
  component,
) => {
  if (!component.hasUnsavedChanges?.()) {
    return true;
  }

  return window.confirm(UNSAVED_CHANGES_MESSAGE);
};
