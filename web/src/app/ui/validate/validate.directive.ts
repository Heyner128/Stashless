import { afterNextRender, Directive, ElementRef, inject, Injector } from '@angular/core';

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * Checks a form's fields when it is submitted and shows each error under its field (in the
 * `.field` holding the control: red outline, 13px red text) instead of the browser's bubbles.
 * The submit handler only runs once every field is valid. Constraints stay the native ones
 * (`required`, `min`, `minlength`, `pattern`, `type="email"`, `setCustomValidity()`); a control's
 * `data-error` attribute replaces the "required" message (e.g. the hidden inputs of app-select and
 * app-multiple-input) and `data-pattern-error` says what a `pattern` asks for. Errors update as the
 * person types, once the form has been submitted.
 *
 * `<form [formGroup]="form" (submit)="save()" appValidate>`
 */
@Directive({ selector: 'form[appValidate]' })
export class ValidateDirective {
  private readonly form: HTMLFormElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private checked = false;

  constructor() {
    this.form.noValidate = true;
    // Capturing runs before the form's own (submit) handlers, so they can be skipped.
    this.form.addEventListener('submit', (event) => this.submit(event), true);
    const recheck = () => this.checked && this.show();
    this.form.addEventListener('input', recheck);
    this.form.addEventListener('change', recheck);
  }

  private submit(event: Event) {
    this.checked = true;
    const invalid = this.show();
    if (!invalid.length) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // Fires `invalid` on each: a closed disclosure row opens, a hidden input focuses its control.
    invalid.forEach((control) => control.checkValidity());
    const first = invalid[0];
    const focus = () => (first.tabIndex < 0 ? first.dispatchEvent(new Event('invalid')) : first.focus());
    if (first.checkVisibility?.() ?? true) focus();
    else afterNextRender(focus, { injector: this.injector });
  }

  /** Writes or clears every field's error; returns the invalid controls. */
  private show(): Control[] {
    const invalid: Control[] = [];
    for (const element of Array.from(this.form.elements)) {
      const control = element as Control;
      if (!('validity' in control) || !control.willValidate) continue;
      const message = control.validity.valid ? '' : this.message(control);
      if (message) invalid.push(control);
      this.mark(control, message);
    }
    return invalid;
  }

  private mark(control: Control, message: string) {
    const field = control.closest('.field');
    // ponytail: a control outside a .field (the stepper) only gets aria-invalid, no text.
    if (message && control.tabIndex >= 0) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
    if (!field) return;
    let error = field.querySelector<HTMLElement>(':scope > .field-error');
    if (!message) {
      error?.remove();
      field.classList.remove('field--invalid');
      return;
    }
    if (!error) {
      error = document.createElement('span');
      error.className = 'field-error';
      error.id = `${control.id || control.name}-error`;
      field.append(error);
    }
    error.textContent = message;
    field.classList.add('field--invalid');
    if (control.tabIndex >= 0) control.setAttribute('aria-describedby', error.id);
  }

  private message(control: Control): string {
    const validity = control.validity;
    if (validity.valueMissing) return control.dataset['error'] ?? $localize`Required`;
    if (validity.badInput) return $localize`Enter a number`;
    if (validity.typeMismatch && control.type === 'email') return $localize`Enter an email address`;
    if (validity.rangeUnderflow) return $localize`At least ${(control as HTMLInputElement).min}:min:`;
    if (validity.rangeOverflow) return $localize`At most ${(control as HTMLInputElement).max}:max:`;
    if (validity.tooShort) return $localize`At least ${(control as HTMLInputElement).minLength}:min: characters`;
    if (validity.patternMismatch) return control.dataset['patternError'] ?? control.validationMessage;
    return control.validationMessage;
  }
}
