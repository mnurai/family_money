import { useMemo } from 'react';
import { api, type Account, type Category, type Member } from '../api';
import { categoryLabel, useI18n } from '../i18n';
import { useLoad } from './session';

/** Accounts, categories and members that most screens need for names and pickers. */
export function useRefData() {
  const { lang, t } = useI18n();
  const { data, loading } = useLoad(async () => {
    const [accounts, categories, members] = await Promise.all([api.accounts(), api.categories(), api.allMembers()]);
    return { accounts, categories, members };
  });
  return useMemo(() => {
    const accounts: Account[] = data?.accounts ?? [];
    // System categories (FR-14) are shown in the interface language; family categories keep their name.
    const categories: Category[] = (data?.categories ?? []).map((c) => (c.isSystem ? { ...c, name: categoryLabel(c.name) } : c));
    const members: Member[] = data?.members ?? [];
    const accountName = (id: number | null) => accounts.find((a) => a.accountId === id)?.name ?? t('common.account');
    const categoryName = (id: number | null) => categories.find((c) => c.categoryId === id)?.name ?? '';
    const memberName = (id: number) => members.find((m) => m.memberId === id)?.fullName ?? t('common.formerMember');
    return { loading: loading && !data, accounts, categories, members, accountName, categoryName, memberName };
  }, [data, loading, lang, t]);
}
