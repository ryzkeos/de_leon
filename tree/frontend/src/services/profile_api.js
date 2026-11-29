import { api } from './api.js';

export const update_profile = (values) => api('PATCH', '/api/profile', { body: values }).then((data) => data.user);
export const upload_avatar = (file) =>
  api('PUT', '/api/profile/avatar', {
    body: file,
    headers: { 'content-type': file.type, 'x-file-name': encodeURIComponent(file.name) }
  }).then((data) => data.user);
export const remove_avatar = () => api('DELETE', '/api/profile/avatar').then((data) => data.user);
export const change_password = (values) => api('POST', '/api/profile/password', { body: values });
