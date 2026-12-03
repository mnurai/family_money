// The API answers with English messages (NFR-15). The UI shows them in the chosen language by
// matching the known texts below; an unknown message is shown as it came.
import { has, t } from './core';

type Rule = [RegExp, string, string[]?];

// Order matters only where one pattern contains another.
const RULES: Rule[] = [
  [/^Please log in$/, 'api.pleaseLogIn'],
  [/^Your account has been blocked$/, 'api.blocked'],
  [/^Create a family or accept an invitation first$/, 'api.noFamily'],
  [/^You do not have permission to do this$/, 'api.forbidden'],
  [/^(Account|Member|Transaction|Budget|Goal|Challenge|User) not found$/, 'api.notFound', ['what']],
  [/^Type must be INCOME, EXPENSE or TRANSFER$/, 'api.badType'],
  [/^Amount must be greater than 0$/, 'api.amountPositive'],
  [/^Amount can have at most 2 decimal places$/, 'api.amountDecimals'],
  [/^Amount is too large$/, 'api.amountTooLarge'],
  [/^Date cannot be later than today\..*$/, 'api.futureDate'],
  [/^Description can be at most 255 characters$/, 'api.descriptionLong'],
  [/^Account (.+) is archived$/, 'api.accountArchived', ['name']],
  [/^You do not have access to this account$/, 'api.noAccountAccess'],
  [/^Choose an income category$/, 'api.chooseIncomeCategory'],
  [/^Choose an expense category$/, 'api.chooseExpenseCategory'],
  [/^Category (.+) is archived$/, 'api.categoryArchived', ['name']],
  [/^Category must be of type (INCOME|EXPENSE)$/, 'api.categoryType', ['type']],
  [/^Not enough money on (.+) \(balance (.+)\)$/, 'api.notEnoughMoney', ['name', 'balance']],
  [/^Choose the account the money is paid from$/, 'api.chooseSource'],
  [/^Choose the account the money goes to$/, 'api.chooseDestination'],
  [/^Children can record only income and expenses$/, 'api.childNoTransfer'],
  [/^Choose both accounts for the transfer$/, 'api.chooseBothAccounts'],
  [/^Choose two different accounts$/, 'api.differentAccounts'],
  [/^(.+) would go below (.+) \(balance after the change (.+)\)\. Fix the later transactions first\.$/, 'api.wouldGoBelow', ['name', 'floor', 'after']],
  [/^Email or password is incorrect$/, 'api.wrongCredentials'],
  [/^Too many failed attempts\. Try again after (.+)\.$/, 'api.locked', ['time']],
  [/^Enter your full name$/, 'api.enterFullName'],
  [/^Enter a valid email address$/, 'api.enterEmail'],
  [/^Password must be at least 8 characters and contain a letter and a digit$/, 'api.weakPassword'],
  [/^Accept the privacy notice to continue$/, 'api.acceptPrivacy'],
  [/^An account with this email already exists$/, 'api.emailTaken'],
  [/^You already belong to a family\. Leave it first to join another one\.$/, 'api.alreadyInFamilyLeave'],
  [/^You already belong to a family$/, 'api.alreadyInFamily'],
  [/^Enter a family name$/, 'api.enterFamilyName'],
  [/^This link is not valid or has expired$/, 'api.linkInvalid'],
  // System administrator (FR-39)
  [/^Enter a reason for blocking \(up to 500 characters\)$/, 'api.adminReason'],
  [/^A system administrator cannot be blocked$/, 'api.adminCannotBlockAdmin'],
  [/^This account is already blocked$/, 'api.adminAlreadyBlocked'],
  [/^This account is not blocked$/, 'api.adminNotBlocked'],
  [/^This invitation was sent to another email address$/, 'api.inviteOtherEmail'],
  [/^This invitation has expired, ask the family owner for a new one$/, 'api.inviteExpired'],
  [/^This person is already a member of your family$/, 'api.alreadyMember'],
  [/^A pending invitation for this email already exists$/, 'api.invitePending'],
  [/^The family always has one owner\. Transfer ownership first\.$/, 'api.oneOwner'],
  [/^The owner cannot be removed\. Transfer ownership first\.$/, 'api.ownerNotRemovable'],
  [/^Enter an account name$/, 'api.enterAccountName'],
  [/^Account name can be at most 60 characters$/, 'api.accountNameLong'],
  [/^An account with this name already exists$/, 'api.accountNameTaken'],
  [/^Enter the credit limit$/, 'api.enterCreditLimit'],
  [/^Opening balance cannot be negative$/, 'api.openingNegative'],
  [/^Opening balance cannot be below the credit limit$/, 'api.openingBelowLimit'],
  [/^The current debt is larger than this credit limit$/, 'api.debtOverLimit'],
  [/^Move the remaining money to another account first$/, 'api.moveMoneyFirst'],
  [/^Accounts can be shared only with child members$/, 'api.shareOnlyChildren'],
  [/^You can edit only transactions you recorded$/, 'api.editOwnOnly'],
  [/^You can delete only transactions you recorded$/, 'api.deleteOwnOnly'],
  [/^Budgets can be set only for expense categories$/, 'api.budgetExpenseOnly'],
  [/^Limit must be greater than 0$/, 'api.limitPositive'],
  [/^Enter a goal name$/, 'api.enterGoalName'],
  [/^Target amount must be greater than 0$/, 'api.targetPositive'],
  [/^Target date cannot be in the past$/, 'api.targetDatePast'],
  [/^Link the goal to a savings account$/, 'api.goalNeedsSavings'],
  [/^This savings account already has a goal$/, 'api.goalExists'],
  [/^Enter a challenge name$/, 'api.enterChallengeName'],
  [/^Challenge name can be at most 100 characters$/, 'api.challengeNameLong'],
  [/^Challenges can be set only for child members$/, 'api.challengeOnlyChildren'],
  [/^Choose an account shared with this child$/, 'api.challengeSharedAccount'],
  [/^This child already has an active challenge$/, 'api.challengeExists'],
  [/^The account already has (.+)\. Choose a bigger target\.$/, 'api.challengeTargetLow', ['balance']],

  [/^This month already has a family challenge$/, 'api.familyChallengeExists'],
  [/^Only an active challenge can be cancelled$/, 'api.onlyActiveCancel'],

  [/^Cannot reach the bot service at (\S+)\. Start it: (.+)$/, 'api.botUnreachable', ['url', 'command']],
  [/^The bot service refused the key\. Check VITE_BOT_API_KEY and BOT_API_KEY match\.$/, 'api.botKeyRefused'],
  [/^BOT_API_KEY is not set for the bot service \(\.env\)\.$/, 'api.botKeyMissing'],
  [/^The bot service answered (\d+)\.$/, 'api.botStatus', ['status']],

  // Notifications (FR-35)
  [/^Family challenge “(.+)” complete! Great teamwork\.$/, 'notif.familyChallengeChild', ['name']],
  [/^Family challenge “(.+)” complete: together you saved (.+)$/, 'notif.familyChallengeDone', ['name', 'amount']],
  [/^(.+) budget exceeded: (.+) of (.+)$/, 'notif.budget100', ['category', 'spent', 'limit']],
  [/^(.+) budget is (\d+) % used \((.+) of (.+)\)$/, 'notif.budget80', ['category', 'percent', 'spent', 'limit']],
  [/^Goal “(.+)” achieved: (.+) saved$/, 'notif.goalAchieved', ['name', 'amount']],
  [/^Challenge “(.+)” complete: you saved (.+)!$/, 'notif.challengeDone', ['name', 'amount']],
  [/^(.+) completed the challenge “(.+)” \((.+)\)$/, 'notif.childChallengeDone', ['child', 'name', 'amount']],
  [/^(.+) declined your invitation$/, 'notif.inviteDeclined', ['name']],
  [/^(.+) accepted your invitation$/, 'notif.inviteAccepted', ['name']],
];

/** Name of a system category (FR-14) in the current language; family categories keep their own name. */
export function categoryLabel(name: string): string {
  const key = `category.${name}`;
  return has(key) ? t(key) : name;
}

export function translateApiMessage(message: string): string {
  if (!message) return message;
  for (const [re, key, names = []] of RULES) {
    const m = re.exec(message);
    if (!m) continue;
    const params: Record<string, string> = {};
    names.forEach((n, i) => {
      const v = m[i + 1];
      params[n] = n === 'category' ? categoryLabel(v) : n === 'what' ? t(`api.entity.${v}`) : n === 'type' ? t(`type.${v}`) : v;
    });
    return t(key, params);
  }
  return message;
}
