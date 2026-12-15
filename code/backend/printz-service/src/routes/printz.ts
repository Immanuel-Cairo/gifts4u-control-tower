import {prisma} from '../lib/prisma.js';
import {Router} from 'express';
import {printZService} from '../services/index.js';
import {asyncHandler} from '../middleware/errorHandling.js';
import {renderPrintJobsPage} from '../views/printJobsPage.js';
import {createPrintJobSchema, printJobsFilterSchema, updateStatusSchema} from '../validation/schemas.js';

export const printzRouter = Router();

printzRouter.get('/', asyncHandler(async (req, res) => {
    const printJobs = await printZService.getPrintJobs();

    if (req.query.view === 'transport') {
        const data = printJobs.map(({orderId, itemId, sku, status}) => ({orderId, itemId, sku, status}));
        res.json({data, meta: {count: data.length}});
        return;
    }

    // Een browser vraagt om HTML en krijgt een overzichtspagina; de gateway en frontend krijgen JSON.
    if (req.accepts(['json', 'html']) === 'html') {
        const {filter} = printJobsFilterSchema.parse(req.query);
        res.send(renderPrintJobsPage(printJobs, filter));
        return;
    }

    res.json({data: printJobs, meta: {count: printJobs.length}});
}));

/** Printverzoek vanuit de webshop: één orderregel = één printopdracht. */
printzRouter.post('/', asyncHandler(async (req, res) => {
    const input = createPrintJobSchema.parse(req.body);
    // Een webshopontwerp wordt pas bij ontvangst zichtbaar voor de printoperator.
    const design = await prisma.pendingDesign.upsert({
        where: {itemId: input.itemId}, create: input, update: {},
    });
    if (design.orderId !== input.orderId || design.sku !== input.sku || design.designUrl !== input.designUrl) {
        res.sendStatus(409);
        return;
    }
    res.status(202).json({data: {itemId: input.itemId}});
}));

// Voorlopig vaste medewerker; later komt dit uit de ingelogde gebruiker.
const PRINTZ_EMPLOYEE = 'Ashraf';

/** Status van een printopdracht wijzigen, vanuit het formulier op de overzichtspagina of als JSON. */
printzRouter.post('/:id/status', asyncHandler(async (req, res) => {
    const {status} = updateStatusSchema.parse(req.body);
    const result = await printZService.updateStatus(req.params.id, status, PRINTZ_EMPLOYEE);

    if (!result.ok && result.reason === 'NOT_FOUND') {
        res.status(404).json({error: {code: 'NOT_FOUND', message: 'Printopdracht niet gevonden'}});
        return;
    }

    if (!result.ok && result.reason === 'LOCKED') {
        res.status(409).json({
            error: {code: 'PRINT_JOB_LOCKED', message: 'Een verzendklare printopdracht kan niet meer worden aangepast'},
        });
        return;
    }

    // Na een formulier terug naar het overzicht, zodat de pagina de nieuwe status laat zien.
    if (req.accepts(['json', 'html']) === 'html') {
        res.redirect(303, '/printz');
        return;
    }

    res.json({data: result.ok ? result.printJob : null});
}));
