"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listPaymentMethods = listPaymentMethods;
exports.listProjectStatuses = listProjectStatuses;
exports.listProjectInvoicingTypes = listProjectInvoicingTypes;
exports.createProject = createProject;
exports.updateProject = updateProject;
exports.getProject = getProject;
const utils_js_1 = require("./utils.js");
/**
 * List the payment methods, optionally filtered by value
 */
async function listPaymentMethods(client, filter) {
    return (0, utils_js_1.listAll)(client, "/payment-methods", { query: { value: filter?.value } });
}
/**
 * List the project statuses, optionally filtered by value
 */
async function listProjectStatuses(client, filter) {
    return (0, utils_js_1.listAll)(client, "/project-statuses", { query: { value: filter?.value } });
}
/**
 * List the project invoicing types
 */
async function listProjectInvoicingTypes(client) {
    return (0, utils_js_1.listAll)(client, "/project-invoicing-types");
}
/**
 * Create a project
 */
async function createProject(client, payload) {
    return client.request("/projects", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
/**
 * Update a project and its milestones (only the fields given are sent)
 */
async function updateProject(client, id, payload) {
    return client.request(`/projects/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}
/**
 * Get a project, with its milestones when it has some
 */
async function getProject(client, id) {
    return client.request(`/projects/${encodeURIComponent(id)}`);
}
