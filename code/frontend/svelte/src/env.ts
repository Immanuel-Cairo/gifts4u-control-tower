import {defineEnvVars} from '@sveltejs/kit/env';

// zorgt ervoor dat de env variabelen in deze versie herkenbaar zijn
export const variables = defineEnvVars({
    // Default keeps `npm run build` working before a local .env is copied.
    GATEWAY_SERVICE_API_URL: {
        schema: (value) => value || 'http://localhost:3000'
    },
});
