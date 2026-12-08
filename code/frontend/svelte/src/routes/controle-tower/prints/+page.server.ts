import {api} from "#lib/server/api.ts";
import {error, fail, redirect} from '@sveltejs/kit';
import type {PrintJobDTO} from '#lib/DTO/printJobsDTO.ts';
import type {PageServerLoad} from "../../../.svelte-kit/types/src/routes/prints/$types";

export const load: PageServerLoad = async ({}) => {
    const response = await api(fetch, '/printz').catch(() => null);

    if (response?.status === 403) error(403, 'Aleen ingelogde personen kunnen deze informatie zien');
    if (!response?.ok) error(503, "de printz opdrachten kunnen niet worden geladen. Probeer het later opnieuw.");
    const result: { data: PrintJobDTO[] } = await response.json();
    const printJobs = result.data;
    return {printJobs};

}
