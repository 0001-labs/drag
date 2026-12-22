import { configureI18n } from '@0001-labs/design-system-1/ds1/1-root/i18n';
import { startScaling } from '@0001-labs/design-system-1/ds1/1-root/scaling';
import '@0001-labs/design-system-1/ds1/1-root/grid';

configureI18n({ languages: ['en'], autoLoad: false, sharedWords: true });
startScaling({ snap: 'layout' });
