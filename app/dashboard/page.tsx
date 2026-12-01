"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import Swal from "sweetalert2";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  Home,
  CalendarCheck,
  MapPin,
  Plus,
  Check,
  X as XIcon,
  Clock,
  CheckCircle2,
  RotateCcw,
  Trash2,
} from "lucide-react";

type MyListing = {
  id: string;
  title: string;
  address: string;
  price: number;
  listingType: "RENT" | "SALE";
  status: string;
  images: string[];
  _count: { visitRequests: number };
};

type VisitRequest = {
  id: string;
  visitDate: string;
  visitTime: string;
  message: string | null;
  status: string;
  listing: { title: string; address: string; images: string[] };
  tenant: { name: string; email: string };
};

type ListingStatus = "ACTIVE" | "RENTED" | "SOLD";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  COMPLETED: "bg-gray-100 text-gray-600",
  CANCELLED: "bg-gray-100 text-gray-400",
};

const LISTING_STATUS: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-emerald-100 text-emerald-700" },
  RENTED: { label: "Rented", className: "bg-amber-100 text-amber-700" },
  SOLD: { label: "Sold", className: "bg-amber-100 text-amber-700" },
  PENDING: { label: "Pending", className: "bg-gray-100 text-gray-600" },
};

const STATUS_CONFIRM: Record<
  ListingStatus,
  { title: string; text: string; button: string }
> = {
  RENTED: {
    title: "Mark as rented?",
    text: "It will be hidden from search. Pending and confirmed visits will be cancelled and those tenants notified.",
    button: "Yes, mark as rented",
  },
  SOLD: {
    title: "Mark as sold?",
    text: "It will be hidden from search. Pending and confirmed visits will be cancelled and those tenants notified.",
    button: "Yes, mark as sold",
  },
  ACTIVE: {
    title: "Make available again?",
    text: "This property will show up in search again.",
    button: "Yes, make available",
  },
};

export default function DashboardPage() {
  const router = useRouter();
  const { status } = useSession();

  const [activeTab, setActiveTab] = useState<"listings" | "requests">("listings");
  const [listings, setListings] = useState<MyListing[]>([]);
  const [requests, setRequests] = useState<VisitRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?redirect=/dashboard");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;

    const loadData = async () => {
      setLoading(true);
      try {
        const [listingsRes, requestsRes] = await Promise.all([
          fetch("/api/listings/my-listings"),
          fetch("/api/visits?role=owner"),
        ]);
        setListings(listingsRes.ok ? await listingsRes.json() : []);
        setRequests(requestsRes.ok ? await requestsRes.json() : []);
      } catch {
        Swal.fire({
          icon: "error",
          title: "Failed to load dashboard",
          confirmButtonColor: "#16A34A",
        });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [status]);

  // Listing status badle / delete hole visit request gulo change hoy, tai abar load
  const refreshRequests = async () => {
    try {
      const res = await fetch("/api/visits?role=owner");
      if (res.ok) setRequests(await res.json());
    } catch {
      // silent: purono list thakbe
    }
  };

  const handleRequestAction = async (id: string, newStatus: "CONFIRMED" | "REJECTED") => {
    try {
      const res = await fetch(`/api/visits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error("Failed");

      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
      );

      Swal.fire({
        icon: "success",
        title: newStatus === "CONFIRMED" ? "Visit Confirmed" : "Request Rejected",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Something Went Wrong",
        confirmButtonColor: "#16A34A",
      });
    }
  };

  const changeListingStatus = async (listing: MyListing, newStatus: ListingStatus) => {
    const copy = STATUS_CONFIRM[newStatus];

    const confirm = await Swal.fire({
      icon: "question",
      title: copy.title,
      text: copy.text,
      showCancelButton: true,
      confirmButtonText: copy.button,
      confirmButtonColor: "#16A34A",
      cancelButtonColor: "#9CA3AF",
    });
    if (!confirm.isConfirmed) return;

    setBusyId(listing.id);
    try {
      const res = await fetch(`/api/listings/${listing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();

      if (!res.ok) {
        Swal.fire({
          icon: "error",
          title: "Could not update",
          text: data.error || "Something went wrong.",
          confirmButtonColor: "#16A34A",
        });
        return;
      }

      setListings((prev) =>
        prev.map((l) => (l.id === listing.id ? { ...l, status: data.status } : l))
      );
      if (newStatus !== "ACTIVE") await refreshRequests();

      Swal.fire({
        icon: "success",
        title:
          newStatus === "RENTED"
            ? "Marked as rented"
            : newStatus === "SOLD"
            ? "Marked as sold"
            : "Property is available again",
        timer: 1300,
        showConfirmButton: false,
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Something Went Wrong",
        confirmButtonColor: "#16A34A",
      });
    } finally {
      setBusyId(null);
    }
  };

  const deleteListing = async (listing: MyListing) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: "Delete this listing?",
      text: `"${listing.title}" will be permanently deleted along with its visit requests and chats. This cannot be undone.`,
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      confirmButtonColor: "#DC2626",
      cancelButtonColor: "#9CA3AF",
    });
    if (!confirm.isConfirmed) return;

    setBusyId(listing.id);
    try {
      const res = await fetch(`/api/listings/${listing.id}`, { method: "DELETE" });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        Swal.fire({
          icon: "error",
          title: "Could not delete",
          text: data?.error || "Something went wrong.",
          confirmButtonColor: "#16A34A",
        });
        return;
      }

      setListings((prev) => prev.filter((l) => l.id !== listing.id));
      await refreshRequests();

      Swal.fire({
        icon: "success",
        title: "Listing deleted",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Something Went Wrong",
        confirmButtonColor: "#16A34A",
      });
    } finally {
      setBusyId(null);
    }
  };

  if (status === "loading" || loading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-10 animate-pulse space-y-4">
          <div className="h-8 w-48 bg-gray-200 rounded" />
          <div className="h-40 bg-gray-100 rounded-2xl" />
          <div className="h-40 bg-gray-100 rounded-2xl" />
        </div>
        <Footer />
      </main>
    );
  }

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 md:px-8 py-10 w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">
              Manage your listings and visit requests.
            </p>
          </div>
          <Link href="/listings/new">
            <Button className="bg-primary hover:bg-primary-dark text-white flex items-center gap-2">
              <Plus size={18} /> New Listing
            </Button>
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("listings")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition flex items-center gap-2 ${
              activeTab === "listings"
                ? "border-primary text-primary"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Home size={16} /> My Listings ({listings.length})
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition flex items-center gap-2 relative ${
              activeTab === "requests"
                ? "border-primary text-primary"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <CalendarCheck size={16} /> Visit Requests ({requests.length})
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
                {pendingCount}
              </span>
            )}
          </button>
        </div>

        {/* My Listings Tab */}
        {activeTab === "listings" && (
          <div className="space-y-4">
            {listings.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                <Home size={36} className="text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No listings yet</p>
                <p className="text-gray-400 text-sm mt-1 mb-5">
                  Start by adding your first property.
                </p>
                <Link href="/listings/new">
                  <Button className="bg-primary hover:bg-primary-dark text-white">
                    List Your Property
                  </Button>
                </Link>
              </div>
            ) : (
              listings.map((listing) => {
                const statusStyle = LISTING_STATUS[listing.status] ?? LISTING_STATUS.PENDING;
                const isActive = listing.status === "ACTIVE";
                const closedStatus: ListingStatus =
                  listing.listingType === "RENT" ? "RENTED" : "SOLD";
                const busy = busyId === listing.id;

                return (
                  <div
                    key={listing.id}
                    className={`bg-white border border-gray-100 rounded-xl p-4 hover:shadow-sm transition ${
                      isActive ? "" : "bg-gray-50/60"
                    }`}
                  >
                    <div className="flex gap-4">
                      <Link
                        href={`/listings/${listing.id}`}
                        className="relative w-24 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0"
                      >
                        {listing.images[0] ? (
                          <Image
                            src={listing.images[0]}
                            alt={listing.title}
                            fill
                            sizes="96px"
                            className={`object-cover ${isActive ? "" : "grayscale opacity-70"}`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
                            No Image
                          </div>
                        )}
                      </Link>

                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/listings/${listing.id}`}
                          className="block font-semibold text-gray-900 truncate hover:text-primary transition"
                        >
                          {listing.title}
                        </Link>
                        <p className="text-gray-500 text-xs flex items-center gap-1 mt-0.5">
                          <MapPin size={12} /> {listing.address}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2">
                          <span className="text-primary font-bold text-sm">
                            ৳{listing.price.toLocaleString()}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusStyle.className}`}
                          >
                            {statusStyle.label}
                          </span>
                          <span className="text-xs text-gray-400">
                            {listing._count.visitRequests} visit requests
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                      {isActive ? (
                        <Button
                          onClick={() => changeListingStatus(listing, closedStatus)}
                          disabled={busy}
                          variant="outline"
                          className="text-xs border-primary/30 text-primary hover:bg-primary-light flex items-center gap-1.5"
                        >
                          <CheckCircle2 size={15} />
                          {listing.listingType === "RENT" ? "Mark as Rented" : "Mark as Sold"}
                        </Button>
                      ) : (
                        <Button
                          onClick={() => changeListingStatus(listing, "ACTIVE")}
                          disabled={busy}
                          variant="outline"
                          className="text-xs border-primary/30 text-primary hover:bg-primary-light flex items-center gap-1.5"
                        >
                          <RotateCcw size={15} /> Make Available Again
                        </Button>
                      )}

                      <Button
                        onClick={() => deleteListing(listing)}
                        disabled={busy}
                        variant="outline"
                        className="text-xs border-red-200 text-red-500 hover:bg-red-50 flex items-center gap-1.5 ml-auto"
                      >
                        <Trash2 size={15} /> Delete
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Visit Requests Tab */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            {requests.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                <CalendarCheck size={36} className="text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No visit requests yet</p>
                <p className="text-gray-400 text-sm mt-1">
                  Requests from interested tenants will show up here.
                </p>
              </div>
            ) : (
              requests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white border border-gray-100 rounded-xl p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-3 min-w-0">
                      <div className="relative w-16 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                        {req.listing.images[0] && (
                          <Image
                            src={req.listing.images[0]}
                            alt={req.listing.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 text-sm truncate">
                          {req.listing.title}
                        </h3>
                        <p className="text-gray-500 text-xs mt-0.5">
                          Requested by <span className="font-medium">{req.tenant.name}</span>
                        </p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <CalendarCheck size={12} />
                            {new Date(req.visitDate).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={12} /> {req.visitTime}
                          </span>
                        </div>
                        {req.message && (
                          <p className="text-xs text-gray-500 mt-1.5 italic">
                            &quot;{req.message}&quot;
                          </p>
                        )}
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${STATUS_STYLES[req.status]}`}
                    >
                      {req.status}
                    </span>
                  </div>

                  {req.status === "PENDING" && (
                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                      <Button
                        onClick={() => handleRequestAction(req.id, "CONFIRMED")}
                        className="flex-1 bg-primary hover:bg-primary-dark text-white flex items-center justify-center gap-1.5 text-sm"
                      >
                        <Check size={15} /> Accept
                      </Button>
                      <Button
                        onClick={() => handleRequestAction(req.id, "REJECTED")}
                        variant="outline"
                        className="flex-1 border-red-200 text-red-500 hover:bg-red-50 flex items-center justify-center gap-1.5 text-sm"
                      >
                        <XIcon size={15} /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}