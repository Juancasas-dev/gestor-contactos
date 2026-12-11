// Cómo llega un contacto desde la API.
export type ContactType = "CLIENTE" | "PROVEEDOR";

export type Phone = { type: "CELULAR" | "FIJO"; number: string };

export type Contact = {
  id: number;
  type: ContactType;
  firstName: string;
  lastName: string;
  dni: string;
  photoUrl: string;
  phones: Phone[];
  emails: string[];
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
  deletedBy: string | null;
  deletedAt: string | null;
};
