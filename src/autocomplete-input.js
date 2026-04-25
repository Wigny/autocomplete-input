import Combobox from '@github/combobox-nav';
import debounce from './debounce.js';

export class AutocompleteInputElement extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ['value'];

  #value = null;
  #open = false;
  #combobox = null;
  #inputWithListeners = null;
  #observer = null;

  constructor() {
    super();
    this.elementInternals = this.attachInternals();
  }

  get name() {
    return this.getAttribute('name');
  }

  get value() {
    return this.#value;
  }

  set value(v) {
    this.#value = v;
    this.elementInternals.setFormValue(v);
  }

  get debounceMs() {
    return parseInt(this.getAttribute('debounce') ?? '300', 10);
  }

  get minLength() {
    return parseInt(this.getAttribute('min-length') ?? '3', 10);
  }

  get searchInput() {
    return this.querySelector('[slot="input"]');
  }

  get list() {
    return this.querySelector('[slot="list"]');
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (newValue !== oldValue) this.value = newValue;
  }

  connectedCallback() {
    this.#setOpenState(this.hasAttribute('open'));

    this.addEventListener('focusout', (e) => {
      if (this.#open && !this.contains(e.relatedTarget)) this.cancel();
    });

    this.#observer = new MutationObserver(() => {
      this.#setupInputListeners();
      this.#initializeComboBox();
    });
    this.#observer.observe(this, { childList: true });

    this.#setupInputListeners();
    this.#initializeComboBox();

    const initialValue = this.getAttribute('value');
    if (initialValue) this.value = initialValue;
  }

  disconnectedCallback() {
    this.#combobox?.stop();
    this.#observer?.disconnect();
  }

  hasState(state) {
    return this.elementInternals.states.has(state);
  }

  #setOpenState(open) {
    this.#open = open;
    const list = this.list;
    if (open) {
      list?.removeAttribute('hidden');
      this.elementInternals.states.add('open');
    } else {
      list?.setAttribute('hidden', '');
      this.elementInternals.states.delete('open');
    }
  }

  startSearch() {
    this.dispatchEvent(new CustomEvent('autocomplete-open', { detail: { name: this.name } }));
    this.#setOpenState(true);
  }

  cancel() {
    this.dispatchEvent(new CustomEvent('autocomplete-close', { detail: { name: this.name } }));
    this.#setOpenState(false);
  }

  #setupInputListeners() {
    const input = this.searchInput;
    if (!input || input === this.#inputWithListeners) return;
    this.#inputWithListeners = input;

    input.addEventListener('focus', () => this.startSearch());
    input.addEventListener('keydown', (e) => this.#onKeyDown(e));
    input.addEventListener('input', debounce(() => this.#onSearch(), this.debounceMs));
  }

  #initializeComboBox() {
    const input = this.searchInput;
    const list = this.list;
    if (!input || !list) return;
    if (this.#combobox?.list === list) return;

    this.#combobox?.stop();
    this.#combobox = new Combobox(input, list);
    this.#combobox.start();
    list.addEventListener('combobox-commit', (e) => this.#onCommit(e));
  }

  #onKeyDown(e) {
    if (e.key === 'Escape') {
      this.cancel();
      e.stopPropagation();
    }
  }

  #onSearch() {
    const input = this.searchInput;
    if (!input) return;
    if (input.value.length >= this.minLength) {
      if (!this.#open) this.#setOpenState(true);
      this.dispatchEvent(new CustomEvent('autocomplete-search', {
        detail: { query: input.value, name: this.name }
      }));
    }
  }

  #onCommit({ target }) {
    const label = target.dataset.label ?? target.textContent.trim();
    const input = this.searchInput;
    if (input) input.value = label;

    this.#setOpenState(false);
    this.value = target.dataset.value;

    this.dispatchEvent(new CustomEvent('autocomplete-commit', {
      detail: { name: this.name, ...target.dataset },
      bubbles: true
    }));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

customElements.define('autocomplete-input', AutocompleteInputElement);
