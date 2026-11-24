import { execSync } from 'child_process';
import * as path from 'path';

export function getLiveTokens(email = 'admin@abrenv.com'): { access: string; refresh: string } {
  const pyCode = `from apps.users.models import User; from rest_framework_simplejwt.tokens import RefreshToken; u = User.objects.get(email='${email}'); r = RefreshToken.for_user(u); print('__TOKEN__' + str(r.access_token) + ':::' + str(r) + '__TOKEN__')`;
  const cwd = path.resolve(__dirname, '../../AbrEnergy');
  const res = execSync(`python manage.py shell -c "${pyCode}"`, { cwd, encoding: 'utf-8' });
  const m = res.match(/__TOKEN__(.*?):::(.*?)__TOKEN__/);
  if (!m) throw new Error('Could not get token: ' + res);
  return { access: m[1], refresh: m[2] };
}

export function queryDb(pyCode: string): string {
  const cwd = path.resolve(__dirname, '../../AbrEnergy');
  return execSync(`python manage.py shell -c "${pyCode}"`, { cwd, encoding: 'utf-8' });
}
