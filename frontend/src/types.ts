/** Equipment as returned by GET /api/equipment and by borrow/return (200 responses). */
export interface Equipment {
  id: number;
  name: string;
  category: string;
  available: boolean;
  borrowerFirstName: string | null;
  borrowerLastName: string | null;
  borrowedAt: string | null;
  lastReturnedAt: string | null;
}

export interface Borrower {
  firstName: string;
  lastName: string;
}

export interface FieldError {
  field: string;
  message: string;
}
