"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import Swal from "sweetalert2";
import { Button } from "@/components/ui/button";
import {
  BadgeCheck,
  Trash2,
  X,
  MapPin,
  BedDouble,
  Bath,
  Ruler,
  CalendarDays,
  CalendarCheck,
  MessageCircleMore,
  Mail,
  Phone,
  ExternalLink,
  Loader2,
  Users,
} from "lucide-react";

const StaticLocationMap = dynamic(() => import("@/components/map/StaticLocationMap"), {
  ssr: false,
  loading: () => <div className="h-64 rounded-xl bg-gray-100 animate-pulse" />,
});

type AdminListing = {
  id: string;
  title: string;
  address: string;
  status: string;
  price: number;
  listingType: "RENT" | "SALE";
  category: string;
  images: string[];
  owner: { name: string; verified: boolean };
};

type ListingDetail = {
  id: string;
  title: string;
  description: string;
  listingType: "RENT" | "SALE";
  category: string;
  price: number;
  bedroom: number | null;
  bathroom: number | null;
  areaSize: number | null;
  bachelorAllowed: boolean;
  address: string;
  lat: number | null;
  lng: number | null;
  images: string[];
  status: string;
  createdAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    image: string | null;
    role: string;
    verified: boolean;
  };
  stats: { visits: number; conversations: number };
  visitBreakdown: Record<string, number>;
  recentVisits: {
    id: string;
    visitDate: string;
    visitTime: string;
    status: string;
    tenant: { name: string };
  }[];
};

const CATEGORY_LABELS: Record<string, string> = {
  FULL_FLAT: "Full Flat",
  MESS: "Mess",
  SEAT: "Seat",
  SUBLET: "Sublet",
  FLAT_SALE: "Flat for Sale",
};

const LISTING_STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700",
  RENTED: "bg-amber-100 text-amber-700",
  SOLD: "bg-amber-100 text-amber-700",
  PENDING: "bg-gray-100 text-gray-600",
};

const VISIT_STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-600",
  COMPLETED: "bg-gray-100 text-gray-600",
  CANCELLED: "bg-gray-100 text-gray-400",
};

const VISIT_ORDER = ["PENDING", "CONFIRMED", "COMPLETED", "REJECTED", "CANCELLED"];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function AdminListingsPage() {
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ListingDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/admin/listings")
      .then((res) => res.json())
      .then((data) => {
        setListings(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;
    setDetail(null);
    setActiveImage(0);
    setDetailLoading(true);

    fetch(`/api/admin/listings/${selectedId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json();
      })
      .then((data: ListingDetail) => {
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
          title: "Could not load listing details",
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

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [selectedId]);

  const removeListing = async (listingId: string) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: "Remove this listing?",
      text: "It will be permanently deleted with its visit requests and chats, and the owner will be notified.",
      showCancelButton: true,
      confirmButtonText: "Yes, remove",
      confirmButtonColor: "#DC2626",
      cancelButtonColor: "#9CA3AF",
    });

    if (!confirm.isConfirmed) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/listings/${listingId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        Swal.fire({
          icon: "error",
          title: "Could not remove listing",
          confirmButtonColor: "#16A34A",
        });
        return;
      }

      setListings((prev) => prev.filter((l) => l.id !== listingId));
      if (selectedId === listingId) setSelectedId(null);

      Swal.fire({
        icon: "success",
        title: "Listing Removed",
        timer: 1000,
        showConfirmButton: false,
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Something went wrong",
        confirmButtonColor: "#16A34A",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="p-6 md:p-10 animate-pulse h-64 bg-gray-100 rounded-2xl m-6" />;
  }

  const images = detail?.images ?? [];

  return (
    <div className="p-6 md:p-10">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-1">Listings</h1>
      <p className="text-gray-500 text-sm mb-8">
        Monitor and moderate all property listings. Click a listing to see details.
      </p>

      {listings.length === 0 ? (
        <div className="text-center py-16 bg-white border border-gray-100 rounded-2xl text-gray-400 text-sm">
          No listings yet.
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => (
            <div
              key={listing.id}
              tabIndex={0}
              onClick={() => setSelectedId(listing.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setSelectedId(listing.id);
              }}
              className="flex items-center gap-4 bg-white border border-gray-100 rounded-xl p-4 cursor-pointer hover:border-primary/40 hover:bg-primary-light/20 focus:border-primary/40 outline-none transition"
            >
              <div className="relative w-16 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                {listing.images[0] && (
                  <Image
                    src={listing.images[0]}
                    alt={listing.title}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm truncate">{listing.title}</p>
                <p className="text-xs text-gray-400 truncate">{listing.address}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  <span className="font-semibold text-primary">
                    ৳{listing.price.toLocaleString()}
                    {listing.listingType === "RENT" ? " /mo" : ""}
                  </span>
                  {" · "}
                  {CATEGORY_LABELS[listing.category] ?? listing.category}
                  {" · "}
                  Owner: {listing.owner.name}{" "}
                  {listing.owner.verified && (
                    <BadgeCheck size={12} className="inline text-primary ml-0.5" />
                  )}
                </p>
              </div>

              <span
                className={`text-xs font-semibold px-2 py-1 rounded-full shrink-0 ${
                  LISTING_STATUS_STYLES[listing.status] ?? "bg-gray-100 text-gray-600"
                }`}
              >
                {listing.status}
              </span>

              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  removeListing(listing.id);
                }}
                className="text-xs border-red-200 text-red-500 hover:bg-red-50 shrink-0"
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* ---------- Listing Details Panel ---------- */}
      {selectedId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSelectedId(null)}
          />

          <aside className="relative w-full max-w-lg h-full bg-white shadow-2xl overflow-y-auto">
            <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-gray-100 px-5 py-4 flex items-center justify-between">
              <h2 className="font-bold text-gray-900">Listing Details</h2>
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
                {/* Photos */}
                <div>
                  <div className="relative h-56 rounded-xl overflow-hidden bg-gray-100">
                    {images.length > 0 ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={images[activeImage]}
                        alt={detail.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                        No photos
                      </div>
                    )}
                    <span
                      className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        LISTING_STATUS_STYLES[detail.status] ?? "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {detail.status}
                    </span>
                  </div>

                  {images.length > 1 && (
                    <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
                      {images.map((img, i) => (
                        <button
                          key={img}
                          type="button"
                          onClick={() => setActiveImage(i)}
                          className={`w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                            i === activeImage
                              ? "border-primary"
                              : "border-transparent opacity-70 hover:opacity-100"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Title / price */}
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs font-semibold bg-primary text-white px-2.5 py-0.5 rounded-full">
                      {detail.listingType === "RENT" ? "For Rent" : "For Sale"}
                    </span>
                    <span className="text-xs font-semibold text-primary bg-primary-light px-2.5 py-0.5 rounded-full">
                      {CATEGORY_LABELS[detail.category] ?? detail.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 leading-snug">
                    {detail.title}
                  </h3>
                  <p className="text-sm text-gray-500 flex items-start gap-1.5 mt-1">
                    <MapPin size={15} className="shrink-0 mt-0.5" /> {detail.address}
                  </p>
                  <p className="text-xl font-bold text-primary mt-3">
                    ৳{detail.price.toLocaleString()}
                    {detail.listingType === "RENT" && (
                      <span className="text-gray-400 text-sm font-normal"> /month</span>
                    )}
                  </p>
                </div>

                {/* Specs */}
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600 border-y border-gray-100 py-3">
                  {detail.bedroom !== null && (
                    <span className="flex items-center gap-1.5">
                      <BedDouble size={16} className="text-primary" /> {detail.bedroom} bed
                    </span>
                  )}
                  {detail.bathroom !== null && (
                    <span className="flex items-center gap-1.5">
                      <Bath size={16} className="text-primary" /> {detail.bathroom} bath
                    </span>
                  )}
                  {detail.areaSize !== null && (
                    <span className="flex items-center gap-1.5">
                      <Ruler size={16} className="text-primary" /> {detail.areaSize} sq ft
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Users size={16} className="text-primary" />
                    {detail.bachelorAllowed ? "Bachelor allowed" : "Family only"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CalendarDays size={16} className="text-primary" />
                    Posted {formatDate(detail.createdAt)}
                  </span>
                </div>

                {/* Description */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                    Description
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                    {detail.description}
                  </p>
                </div>

                {/* Location */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Location
                  </p>
                  {typeof detail.lat === "number" && typeof detail.lng === "number" ? (
                    <StaticLocationMap
                      lat={detail.lat}
                      lng={detail.lng}
                      title={detail.title}
                    />
                  ) : (
                    <p className="text-sm text-gray-400">No map pin was added.</p>
                  )}
                </div>

                {/* Owner */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Owner
                  </p>
                  <div className="border border-gray-100 rounded-xl p-3">
                    <div className="flex items-center gap-3">
                      {detail.owner.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={detail.owner.image}
                          alt={detail.owner.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-primary-light text-primary font-bold flex items-center justify-center shrink-0">
                          {detail.owner.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm flex items-center gap-1.5">
                          <span className="truncate">{detail.owner.name}</span>
                          {detail.owner.verified && (
                            <BadgeCheck size={15} className="text-primary shrink-0" />
                          )}
                        </p>
                        <p className="text-xs text-gray-400">{detail.owner.role}</p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1.5 text-sm text-gray-600">
                      <p className="flex items-center gap-2 min-w-0">
                        <Mail size={14} className="text-gray-400 shrink-0" />
                        <span className="truncate">{detail.owner.email}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone size={14} className="text-gray-400 shrink-0" />
                        {detail.owner.phone || "No phone added"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Activity */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Activity
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="border border-gray-100 rounded-xl p-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                        <CalendarCheck size={16} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-lg font-bold text-gray-900 leading-none">
                          {detail.stats.visits}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-1">Visit requests</p>
                      </div>
                    </div>
                    <div className="border border-gray-100 rounded-xl p-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                        <MessageCircleMore size={16} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-lg font-bold text-gray-900 leading-none">
                          {detail.stats.conversations}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-1">Conversations</p>
                      </div>
                    </div>
                  </div>

                  {VISIT_ORDER.some((s) => detail.visitBreakdown[s]) && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {VISIT_ORDER.filter((s) => detail.visitBreakdown[s]).map((s) => (
                        <span
                          key={s}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${VISIT_STATUS_STYLES[s]}`}
                        >
                          {s}: {detail.visitBreakdown[s]}
                        </span>
                      ))}
                    </div>
                  )}

                  {detail.recentVisits.length > 0 && (
                    <div className="mt-3 border border-gray-100 rounded-xl divide-y divide-gray-100">
                      {detail.recentVisits.map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="text-gray-800 font-medium truncate">
                              {v.tenant.name}
                            </p>
                            <p className="text-xs text-gray-400">
                              {formatDate(v.visitDate)} at {v.visitTime}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                              VISIT_STATUS_STYLES[v.status] ?? "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {v.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row gap-2">
                  <Link
                    href={`/listings/${detail.id}`}
                    target="_blank"
                    className="flex-1"
                  >
                    <Button variant="outline" className="w-full flex items-center justify-center gap-1.5">
                      <ExternalLink size={15} /> View public page
                    </Button>
                  </Link>
                  <Button
                    onClick={() => removeListing(detail.id)}
                    disabled={deleting}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={15} /> {deleting ? "Removing..." : "Remove listing"}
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