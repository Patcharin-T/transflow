"use client";

import { useEffect, useState } from "react";
import { Search, MapPin, User, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import CustomerFormModal from "@/components/manager/CustomerFormModal";
import AddressFormModal from "@/components/manager/AddressFormModal";
import type { CustomerAddress } from "@/types/customer";

export type PickedCustomer = {
  id: string;
  customer_code: string;
  name: string;
};

type Props = {
  customer: PickedCustomer | null;
  addressId: string | null;
  onCustomerChange: (customer: PickedCustomer | null) => void;
  onAddressChange: (addressId: string | null) => void;
};

export default function CustomerAddressPicker({
  customer,
  addressId,
  onCustomerChange,
  onAddressChange,
}: Props) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<PickedCustomer[]>([]);
  const [searching, setSearching] = useState(false);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  const keyword = term.replace(/[,()%*]/g, "").trim();
  const shownResults = keyword ? results : [];

  // ค้นหาลูกค้า (รอ 0.3 วินาทีหลังหยุดพิมพ์ เพื่อไม่ยิงคำสั่งทุกตัวอักษร)
  useEffect(() => {
    if (!keyword) return;
    let cancelled = false;

    const timer = setTimeout(async () => {
      setSearching(true);
      const supabase = createClient();
      const { data } = await supabase
        .from("customers")
        .select("id, customer_code, name")
        .or(`name.ilike.%${keyword}%,customer_code.ilike.%${keyword}%`)
        .order("customer_code")
        .limit(8);
      if (!cancelled) {
        setResults(data ?? []);
        setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [keyword]);

  // โหลดที่อยู่ของลูกค้าที่เลือก
  const customerId = customer?.id;
  useEffect(() => {
    if (!customerId) return;
    let cancelled = false;

    (async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("customer_addresses")
        .select("id, label, address_line, contact_name, contact_phone")
        .eq("customer_id", customerId)
        .order("created_at");
      if (cancelled) return;
      const list = (data ?? []) as CustomerAddress[];
      setAddresses(list);
      if (list.length === 1) onAddressChange(list[0].id);
    })();

    return () => {
      cancelled = true;
    };
  }, [customerId, reloadKey, onAddressChange]);

  function selectCustomer(c: PickedCustomer) {
    setAddresses([]);
    onAddressChange(null);
    onCustomerChange(c);
    setTerm("");
  }

  function clearCustomer() {
    setAddresses([]);
    onAddressChange(null);
    onCustomerChange(null);
  }

  // ยังไม่ได้เลือกลูกค้า: แสดงช่องค้นหา
  if (!customer) {
    return (
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="พิมพ์รหัสหรือชื่อลูกค้า"
            className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-600"
          />
        </div>

        {searching && <p className="text-sm text-slate-400">กำลังค้นหา...</p>}

        {shownResults.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {shownResults.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => selectCustomer(c)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-blue-50"
                >
                  <span className="font-medium text-slate-800">{c.name}</span>
                  <span className="text-slate-500">{c.customer_code}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {keyword && !searching && shownResults.length === 0 && (
          <p className="text-sm text-slate-500">
            ไม่พบลูกค้า ถ้าเป็นลูกค้าใหม่กดปุ่มด้านล่างได้เลย
          </p>
        )}

        <CustomerFormModal onSaved={selectCustomer} />
      </div>
    );
  }

  // เลือกลูกค้าแล้ว: แสดงลูกค้าและรายการที่อยู่
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg bg-blue-50 px-4 py-3">
        <div>
          <p className="font-semibold text-slate-800">{customer.name}</p>
          <p className="text-sm text-slate-500">{customer.customer_code}</p>
        </div>
        <button
          type="button"
          onClick={clearCustomer}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
        >
          เปลี่ยนลูกค้า
        </button>
      </div>

      <p className="text-sm font-medium text-slate-700">เลือกที่อยู่จัดส่ง</p>

      {addresses.length === 0 && (
        <p className="text-sm text-slate-500">ลูกค้ารายนี้ยังไม่มีที่อยู่ กดเพิ่มที่อยู่ด้านล่าง</p>
      )}

      {addresses.map((a) => (
        <label
          key={a.id}
          className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${
            addressId === a.id ? "border-blue-600 bg-blue-50" : "border-slate-200"
          }`}
        >
          <input
            type="radio"
            name="address"
            checked={addressId === a.id}
            onChange={() => onAddressChange(a.id)}
            className="mt-1"
          />
          <div className="space-y-1">
            <p className="font-medium text-slate-800">{a.label}</p>
            <p className="flex gap-2 text-slate-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              {a.address_line}
            </p>
            <p className="flex gap-2 text-slate-600">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              {a.contact_name ?? "-"}
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              {a.contact_phone ?? "-"}
            </p>
          </div>
        </label>
      ))}

      <AddressFormModal
        customerId={customer.id}
        onSaved={(newId) => {
          setReloadKey((k) => k + 1);
          onAddressChange(newId);
        }}
      />
    </div>
  );
}