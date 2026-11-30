import { afterEach, describe, expect, it } from 'vitest';
import { categoryLabel, setLang, t, translateApiMessage } from '.';
import { formatDate, formatMonth, today } from '../lib/dates';
import { formatMoney } from '../lib/money';

afterEach(() => setLang('en'));

describe('NFR-16 interface language', () => {
  it('test_nfr16_switches_between_english_russian_and_kazakh', () => {
    setLang('en');
    expect(t('nav.transactions')).toBe('Transactions');
    setLang('ru');
    expect(t('nav.transactions')).toBe('Операции');
    setLang('kk');
    expect(t('nav.transactions')).toBe('Операциялар');
  });

  it('test_nfr16_russian_plural_forms', () => {
    setLang('ru');
    expect(t('shell.notificationsUnread', { count: 1 })).toBe('Уведомления, 1 непрочитанное');
    expect(t('shell.notificationsUnread', { count: 3 })).toBe('Уведомления, 3 непрочитанных');
  });

  it('test_nfr16_unknown_key_falls_back_to_key', () => {
    setLang('kk');
    expect(t('no.such.key')).toBe('no.such.key');
  });

  it('test_nfr15_api_errors_are_shown_in_the_chosen_language', () => {
    setLang('ru');
    expect(translateApiMessage('Amount must be greater than 0')).toBe('Сумма должна быть больше 0');
    expect(translateApiMessage('Not enough money on Cash (balance 5 000 ₸)')).toBe('Недостаточно средств на счёте «Cash» (баланс 5 000 ₸)');
    setLang('kk');
    expect(translateApiMessage('Choose two different accounts')).toBe('Екі түрлі шотты таңдаңыз');
    expect(translateApiMessage('Something nobody expected')).toBe('Something nobody expected');
  });

  it('test_fr35_notifications_translate_category_names', () => {
    setLang('ru');
    expect(translateApiMessage('Food budget is 85 % used (42 500 ₸ of 50 000 ₸)')).toBe('Бюджет «Продукты» использован на 85 % (42 500 ₸ из 50 000 ₸)');
  });

  it('test_fr14_system_categories_are_translated_family_ones_kept', () => {
    setLang('kk');
    expect(categoryLabel('Refunds')).toBe('Қайтарымдар');
    expect(categoryLabel('Dog food')).toBe('Dog food');
  });

  it('test_nfr16_dates_follow_the_language', () => {
    setLang('ru');
    expect(formatMonth('2026-11')).toBe('Ноябрь 2026');
    expect(formatDate(today())).toBe('Сегодня');
    setLang('kk');
    expect(formatMonth('2026-11')).toBe('2026 ж. Қараша');
  });

  it('test_nfr20_money_format_is_the_same_in_every_language', () => {
    setLang('kk');
    expect(formatMoney(12_500_000)).toBe('125 000 ₸');
  });
});
