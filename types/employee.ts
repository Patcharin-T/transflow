export type Employee = {
  id: string;
  employee_code: string;
  full_name: string;
  phone: string;
  job_title: string | null;
  status: "active" | "resigned";
  pin_issued_at: string | null;
  locked_until: string | null;
};