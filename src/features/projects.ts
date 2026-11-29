import type { KanzenClient } from "../client.js";
import type {
  KanzenPaymentMethod,
  KanzenProjectStatus,
  KanzenProjectInvoicingType,
  KanzenProject,
  KanzenCreateProjectPayload,
  KanzenUpdateProjectPayload,
} from "../types.js";
import { listAll } from "./utils.js";

/**
 * List the payment methods, optionally filtered by value
 */
export async function listPaymentMethods(
  client: KanzenClient,
  filter?: { value?: string },
): Promise<KanzenPaymentMethod[]> {
  return listAll<KanzenPaymentMethod>(client, "/payment-methods", { query: { value: filter?.value } });
}

/**
 * List the project statuses, optionally filtered by value
 */
export async function listProjectStatuses(
  client: KanzenClient,
  filter?: { value?: string },
): Promise<KanzenProjectStatus[]> {
  return listAll<KanzenProjectStatus>(client, "/project-statuses", { query: { value: filter?.value } });
}

/**
 * List the project invoicing types
 */
export async function listProjectInvoicingTypes(
  client: KanzenClient,
): Promise<KanzenProjectInvoicingType[]> {
  return listAll<KanzenProjectInvoicingType>(client, "/project-invoicing-types");
}

/**
 * Create a project
 */
export async function createProject(
  client: KanzenClient,
  payload: KanzenCreateProjectPayload,
): Promise<KanzenProject> {
  return client.request<KanzenProject>("/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * Update a project and its milestones (only the fields given are sent)
 */
export async function updateProject(
  client: KanzenClient,
  id: string,
  payload: KanzenUpdateProjectPayload,
): Promise<KanzenProject> {
  return client.request<KanzenProject>(`/projects/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

/**
 * Get a project, with its milestones when it has some
 */
export async function getProject(
  client: KanzenClient,
  id: string,
): Promise<KanzenProject> {
  return client.request<KanzenProject>(`/projects/${encodeURIComponent(id)}`);
}
