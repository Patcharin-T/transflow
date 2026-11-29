export type CustomerAddress = {
  id: string;
  label: string;
  address_line: string;
  contact_name: string | null;
  contact_phone: string | null;
};

export type Customer = {
  id: string;
  customer_code: string;
  name: string;
  phone: string | null;
  description: string | null;
  customer_addresses: CustomerAddress[];
};