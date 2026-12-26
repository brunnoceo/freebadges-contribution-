import {GitHub} from './github.js?v=3.2.0';

export async function connectAccounts(token, secondToken = '', transport = fetch) {
  const accounts = [];
  try {
    for (const value of secondToken.trim() ? [token, secondToken] : [token]) {
      const account = {api: new GitHub(value, transport)};
      accounts.push(account);
      account.user = await account.api.request('/user');
    }
    const [primary, secondary] = accounts;
    if (secondary && primary.user.login.toLowerCase() === secondary.user.login.toLowerCase()) {
      throw new Error('SAME_ACCOUNT');
    }
    const repos = await primary.api.all('/user/repos?affiliation=owner&sort=updated');
    return {accounts, repos};
  } catch (error) {
    accounts.forEach(({api}) => api.clear());
    throw error;
  }
}

export function availableMode(id, secondaryApi) {
  return id !== 'pair' || Boolean(secondaryApi);
}
