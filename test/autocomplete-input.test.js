import { expect, fixture, oneEvent, nextFrame, aTimeout } from '@open-wc/testing';
import '../src/autocomplete-input';
import { assert } from '@esm-bundle/chai';

const baseFixture = (attrs = '', options = '') => `
  <autocomplete-input name="foo" ${attrs}>
    <input slot="input" />
    <ul slot="list">${options}</ul>
  </autocomplete-input>
`;

it('renders child elements', async () => {
  const el = await fixture(baseFixture());
  expect(el.querySelector('[slot="input"]')).to.exist;
  expect(el.querySelector('[slot="list"]')).to.exist;
});

it('opens the list when the input is focused', async () => {
  const el = await fixture(baseFixture());
  el.querySelector('[slot="input"]').dispatchEvent(new Event('focus'));
  await nextFrame();
  expect(el.querySelector('[slot="list"]').hidden).to.be.false;
  expect(el.hasState('open')).to.be.true;
});

it('emits an autocomplete-search event', async () => {
  const el = await fixture(baseFixture('open debounce="10"'));
  const input = el.querySelector('[slot="input"]');
  input.value = 'bar';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  const { detail } = await oneEvent(el, 'autocomplete-search');
  expect(detail.query).to.equal('bar');
  expect(detail.name).to.equal('foo');
});

it('only dispatches search event when the minimum length is met', async () => {
  const el = await fixture(baseFixture('open min-length="3" debounce="10"'));
  el.addEventListener('autocomplete-search', () => {
    assert.fail('should not fire for short input');
  });
  const input = el.querySelector('[slot="input"]');
  input.value = 'f';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await aTimeout(50);
});

describe('the combobox', () => {
  it('sends autocomplete-commit when an option is clicked', async () => {
    const el = await fixture(baseFixture('open', '<li role="option" data-value="foo" data-label="Foo">Foo</li>'));
    const option = el.querySelector('li[data-value="foo"]');
    const eventPromise = oneEvent(el, 'autocomplete-commit');
    option.click();
    const { detail } = await eventPromise;
    expect(detail.value).to.equal('foo');
    expect(detail.name).to.equal('foo');
  });

  it('sets the input value to the label on commit', async () => {
    const el = await fixture(baseFixture('open', '<li role="option" data-value="bar" data-label="Bar">Bar</li>'));
    el.querySelector('li[data-value="bar"]').click();
    await nextFrame();
    expect(el.querySelector('[slot="input"]').value).to.equal('Bar');
  });

  it('sets form value when an option is clicked', async () => {
    const formElement = await fixture(`
      <form>
        <autocomplete-input name="foo" open>
          <input slot="input" />
          <ul slot="list">
            <li role="option" data-value="bar" data-label="Bar">Bar</li>
          </ul>
        </autocomplete-input>
      </form>
    `);
    formElement.querySelector('li[data-value="bar"]').click();
    expect(new FormData(formElement).get('foo')).to.equal('bar');
  });

  it('sets form value from value attribute', async () => {
    const formElement = await fixture(`
      <form>
        <autocomplete-input name="foo" value="bar">
          <input slot="input" />
          <ul slot="list">
            <li role="option" data-value="bar" data-label="Bar">Bar</li>
          </ul>
        </autocomplete-input>
      </form>
    `);
    expect(new FormData(formElement).get('foo')).to.equal('bar');
  });
});
