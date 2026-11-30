// The campus theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in campus.settings.json and the generated campus.settings.ts;
// change them with `astryx experimental theme editor set campus ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {campusSettings} from './campus.settings';

export const campusTheme = defineTheme({
  extends: campusSettings,
  name: 'campus',
});
