"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Swal from "sweetalert2";
import { Button } from "@/components/ui/button";
import {
  BadgeCheck,
  X,
  Mail,
  Phone,
  CalendarDays,
  KeyRound,
  Home,
  CalendarCheck,
  MessageCircleMore,
  Send,
  ExternalLink,
  Loader2,
} from "lucide-react";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string | null;
  role: string;
  verified: boolean;
  _count: { listings: number };
};

type UserDetail = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string | null;
  bio: string | null;
  role: string;
  verified: boolean;
  createdAt: string;
  signIn: { password: boolean; google: boolean };
  stats: {
    listings: number;
    visitsSent: number;
    visitsReceived: number;
    conversations: number;
  };
  listings: {
    id: string;
    title: string;
    price: number;
    listingType: "RENT" | "SALE";
    status: string;
    images: string[];
    createdAt: string;
  }[];
  verificationRequests: {
    idType: "NID" | "PASSPORT" | "DRIVING_LICENSE";
    status: "PENDING" | "APPROVED" | "REJECTED";
    adminNote: string | null;
    createdAt: string;
    reviewedAt: string | null;
  }[];
};

const ROLE_STYLES: Record<string, string> = {
  TENANT: "bg-sky-100 text-sky-700",
  OWNER: "bg-emerald-100 text-emerald-700",
  ADMIN: "bg-amber-100 text-amber-700",
};

const VERIFY_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-600",
};

const ID_LABELS = {
  NID: "NID",
  PASSPORT: "Passport",
  DRIVING_LICENSE: "Driving License",
} as const;

const LISTING_STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700",
  RENTED: "bg-amber-100 text-amber-700",
  SOLD: "bg-amber-100 text-amber-700",
  PENDING: "bg-gray-100 text-gray-600",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function Avatar({
  name,
  image,
  size,
}: {
  name: string;
  image: string | null;
  size: number;
}) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={name}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className="rounded-full object-cover shrink-0"
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className="rounded-full bg-primary-light text-primary font-bold flex items-center justify-center shrink-0"
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/users")
      .then((res) => res.json())
      .then((data) => {
        setUsers(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;
    setDetail(null);
    setDetailLoading(true);

    fetch(`/api/admin/users/${selectedId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json();
      })
      .then((data: UserDetail) => {
        if (cancelled) return;
        setDetail(data);
        setDetailLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDetailLoading(false);
        setSelectedId(null);
        Swal.fire({
          icon: "error",
          title: "Could not load user details",
          confirmButtonColor: "#16A34A",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  const toggleVerify = async (userId: string, current: boolean) => {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verified: !current }),
    });

    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, verified: !current } : u))
      );
      setDetail((prev) =>
        prev && prev.id === userId ? { ...prev, verified: !current } : prev
      );
      Swal.fire({
        icon: "success",
        title: !current ? "Owner Verified" : "Verification Removed",
        timer: 1000,
        showConfirmButton: false,
      });
    } else {
      Swal.fire({
        icon: "error",
        title: "Could not update",
        confirmButtonColor: "#16A34A",
      });
    }
  };

  if (loading) {
    return <div className="p-6 md:p-10 animate-pulse h-64 bg-gray-100 rounded-2xl m-6" />;
  }

  const latestVerification = detail?.verificationRequests[0] ?? null;

  return (
    <div className="p-6 md:p-10">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-1">Users</h1>
      <p className="text-gray-500 text-sm mb-8">
        Manage all registered users and owner verification. Click a user to see details.
      </p>

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Role</th>
              <th className="text-left px-4 py-3">Listings</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr
                key={u.id}
                tabIndex={0}
                onClick={() => setSelectedId(u.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setSelectedId(u.id);
                }}
                className="border-t border-gray-50 cursor-pointer hover:bg-primary-light/30 focus:bg-primary-light/30 outline-none transition"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} image={u.image} size={36} />
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">{u.name}</p>
                      <p className="text-xs text-gray-400 truncate">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      ROLE_STYLES[u.role] ?? "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">{u._count.listings}</td>
                <td className="px-4 py-3">
                  {u.verified ? (
                    <span className="flex items-center gap-1 text-xs text-primary">
                      <BadgeCheck size={13} /> Verified
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">Not Verified</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleVerify(u.id, u.verified);
                    }}
                    className={
                      u.verified
                        ? "text-xs border border-red-200 text-red-500 hover:bg-red-50 bg-white"
                        : "text-xs bg-primary hover:bg-primary-dark text-white"
                    }
                  >
                    {u.verified ? "Unverify" : "Verify"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---------- User Details Panel ---------- */}
      {selectedId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSelectedId(null)}
          />

          <aside className="relative w-full max-w-md h-full bg-white shadow-2xl overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-gray-100 px-5 py-4 flex items-center justify-between">
              <h2 className="font-bold text-gray-900">User Details</h2>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close"
                className="p-1.5 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition"
              >
                <X size={18} />
              </button>
            </div>

            {detailLoading || !detail ? (
              <div className="flex items-center justify-center py-24 text-gray-400">
                <Loader2 size={24} className="animate-spin" />
              </div>
            ) : (
              <div className="p-5 space-y-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                  <Avatar name={detail.name} image={detail.image} size={64} />
                  <div className="min-w-0">
                    <p className="text-lg font-bold text-gray-900 truncate">
                      {detail.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          ROLE_STYLES[detail.role] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {detail.role}
                      </span>
                      {detail.verified ? (
                        <span className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary-light px-2 py-0.5 rounded-full">
                          <BadgeCheck size={12} /> Verified
                        </span>
                      ) : (
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                          Not verified
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Contact */}
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center gap-2.5 text-gray-600 min-w-0">
                    <Mail size={15} className="text-gray-400 shrink-0" />
                    <span className="truncate">{detail.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-gray-600">
                    <Phone size={15} className="text-gray-400 shrink-0" />
                    <span>{detail.phone || "No phone added"}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-gray-600">
                    <CalendarDays size={15} className="text-gray-400 shrink-0" />
                    <span>Joined {formatDate(detail.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-gray-600">
                    <KeyRound size={15} className="text-gray-400 shrink-0" />
                    <span>
                      Sign-in:{" "}
                      {[
                        detail.signIn.google ? "Google" : null,
                        detail.signIn.password ? "Email & password" : null,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Unknown"}
                    </span>
                  </div>
                </div>

                {detail.bio && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                      Bio
                    </p>
                    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                      {detail.bio}
                    </p>
                  </div>
                )}

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Listings", value: detail.stats.listings, icon: Home },
                    { label: "Visits requested", value: detail.stats.visitsSent, icon: Send },
                    { label: "Visits received", value: detail.stats.visitsReceived, icon: CalendarCheck },
                    { label: "Conversations", value: detail.stats.conversations, icon: MessageCircleMore },
                  ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div
                        key={stat.label}
                        className="border border-gray-100 rounded-xl p-3 flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                          <Icon size={16} className="text-primary" />
                        </div>
                        <div>
                          <p className="text-lg font-bold text-gray-900 leading-none">
                            {stat.value}
                          </p>
                          <p className="text-[11px] text-gray-400 mt-1">{stat.label}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Verification */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    ID Verification
                  </p>
                  {latestVerification ? (
                    <div className="border border-gray-100 rounded-xl p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-gray-700 font-medium">
                          {ID_LABELS[latestVerification.idType]}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            VERIFY_STYLES[latestVerification.status]
                          }`}
                        >
                          {latestVerification.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        Submitted {formatDate(latestVerification.createdAt)}
                      </p>
                      {latestVerification.adminNote && (
                        <p className="text-xs text-gray-500 mt-1.5">
                          Note: {latestVerification.adminNote}
                        </p>
                      )}
                      <Link
                        href="/admin/verifications"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-2"
                      >
                        Open verifications <ExternalLink size={12} />
                      </Link>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">No ID submitted yet.</p>
                  )}
                </div>

                {/* Recent listings */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Recent Listings
                  </p>
                  {detail.listings.length === 0 ? (
                    <p className="text-sm text-gray-400">No listings yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.listings.map((l) => (
                        <Link
                          key={l.id}
                          href={`/listings/${l.id}`}
                          target="_blank"
                          className="flex items-center gap-3 border border-gray-100 rounded-xl p-2.5 hover:border-primary/40 hover:bg-primary-light/20 transition"
                        >
                          <div className="w-14 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            {l.images[0] && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={l.images[0]}
                                alt={l.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {l.title}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              ৳{l.price.toLocaleString()}
                              {l.listingType === "RENT" ? " /mo" : ""}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                              LISTING_STATUS_STYLES[l.status] ?? "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {l.status}
                          </span>
                        </Link>
                      ))}
                      {detail.stats.listings > detail.listings.length && (
                        <p className="text-xs text-gray-400 text-center pt-1">
                          Showing latest {detail.listings.length} of {detail.stats.listings}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Action */}
                <div className="pt-2 border-t border-gray-100">
                  <Button
                    onClick={() => toggleVerify(detail.id, detail.verified)}
                    className={`w-full ${
                      detail.verified
                        ? "border border-red-200 text-red-500 hover:bg-red-50 bg-white"
                        : "bg-primary hover:bg-primary-dark text-white"
                    }`}
                  >
                    {detail.verified ? "Remove Verified Badge" : "Mark as Verified"}
                  </Button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}