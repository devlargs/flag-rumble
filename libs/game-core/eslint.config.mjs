import baseConfig, { gameCoreConfig, sharedLibConfig } from '../../eslint.config.mjs';

export default [...baseConfig, ...sharedLibConfig, ...gameCoreConfig];
