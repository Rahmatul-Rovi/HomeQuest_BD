
"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import Swal from "sweetalert2";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookVisitModal from "@/components/BookVisitModal";
import { Button } from "@/components/ui/button";
import { useWishlistStore } from "@/src/store/wishlistStore";
import {
  MapPin,
  BedDouble,
  Bath,
  Ruler,
  BadgeCheck,
  Heart,
  MessageCircleMore,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
} from "lucide-react";

const StaticLocationMap = dynamic(
  () => import("@/components/map/StaticLocationMap"),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 sm:h-72 rounded-xl bg-gray-100 animate-pulse" />
    ),
  }
);

type ListingDetail = {
  id: string;
  title: string;
  description: string;
  price: number;
  listingType: "RENT" | "SALE";
  category: string;
  bedroom: number | null;
  bathroom: number | null;
  areaSize: number | null;
  bachelorAllowed: boolean;
  address: string;
  lat: number | null;
  lng: number | null;
  images: string[];
  owner: {
    id: string;
    name: string;
    verified: boolean;
    email: string;
  };
};

const CATEGORY_LABELS: Record<string, string> = {
  FULL_FLAT: "Full Flat",
  MESS: "Mess",
  SEAT: "Seat",
  SUBLET: "Sublet",
  FLAT_SALE: "Flat for Sale",
};

export default function ListingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { status } = useSession();
  const isLoggedIn = status === "authenticated";

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [showImagePreview, setShowImagePreview] = useState(false);

  const { isWishlisted, toggleWishlist } = useWishlistStore();

  // Fetch listing
  useEffect(() => {
    fetch(`/api/listings/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        setListing(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        Swal.fire({
          icon: "error",
          title: "Not Found",
          text: "This listing could not be found.",
          confirmButtonColor: "#16A34A",
        });
      });
  }, [id]);

  // Prevent background scrolling and handle keyboard navigation
  useEffect(() => {
    if (!showImagePreview) return;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowImagePreview(false);
      }

      if (!listing || listing.images.length <= 1) return;

      if (e.key === "ArrowRight") {
        setActiveImage((prev) => (prev + 1) % listing.images.length);
      }

      if (e.key === "ArrowLeft") {
        setActiveImage(
          (prev) =>
            (prev - 1 + listing.images.length) % listing.images.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showImagePreview, listing]);

  const askLogin = (text: string) =>
    Swal.fire({
      icon: "info",
      title: "Login Required",
      text,
      showCancelButton: true,
      confirmButtonText: "Log In",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#16A34A",
      cancelButtonColor: "#9CA3AF",
    }).then((result) => {
      if (result.isConfirmed) {
        router.push(`/login?redirect=/listings/${id}`);
      }
    });

  const handleBookVisit = () => {
    if (!isLoggedIn) {
      askLogin("Please log in to book a visit.");
      return;
    }

    setShowBookingModal(true);
  };

  const handleMessageOwner = async () => {
    if (!isLoggedIn) {
      askLogin("Please log in to message the owner.");
      return;
    }

    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: id }),
      });

      if (!res.ok) {
        const data = await res.json();

        Swal.fire({
          icon: "error",
          title: "Cannot Start Chat",
          text: data.error || "Something went wrong.",
          confirmButtonColor: "#16A34A",
        });

        return;
      }

      const conversation = await res.json();
      router.push(`/messages/${conversation.id}`);
    } catch {
      Swal.fire({
        icon: "error",
        title: "Something Went Wrong",
        confirmButtonColor: "#16A34A",
      });
    }
  };

  const nextImage = () => {
    if (!listing) return;

    setActiveImage((prev) => (prev + 1) % listing.images.length);
  };

  const previousImage = () => {
    if (!listing) return;

    setActiveImage(
      (prev) => (prev - 1 + listing.images.length) % listing.images.length
    );
  };

  if (loading || status === "loading") {
    return (
      <main className="min-h-screen bg-white">
        <Navbar />

        <div className="max-w-6xl mx-auto px-4 py-10 animate-pulse space-y-6">
          <div className="h-96 bg-gray-100 rounded-2xl" />
          <div className="h-6 w-2/3 bg-gray-100 rounded" />
          <div className="h-4 w-1/3 bg-gray-100 rounded" />
        </div>

        <Footer />
      </main>
    );
  }

  if (!listing) {
    return (
      <main className="min-h-screen bg-white">
        <Navbar />

        <div className="max-w-xl mx-auto px-4 py-24 text-center">
          <p className="text-gray-500">Listing not found.</p>

          <Link
            href="/listings"
            className="text-primary text-sm font-medium hover:underline"
          >
            ← Back to listings
          </Link>
        </div>

        <Footer />
      </main>
    );
  }

  const images = listing.images || [];
  const wishlisted = isWishlisted(listing.id);

  return (
    <main className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">

        {/* ================= IMAGE GALLERY ================= */}

        <div className="relative w-full h-[280px] sm:h-[400px] md:h-[480px] lg:h-[520px] rounded-2xl overflow-hidden bg-gray-100 mb-5 group">

          {images.length > 0 ? (
            <>
              {/* Main Image */}
              <button
                type="button"
                onClick={() => setShowImagePreview(true)}
                className="absolute inset-0 w-full h-full cursor-zoom-in focus:outline-none"
                aria-label="View image in full screen"
              >
                <Image
                  src={images[activeImage]}
                  alt={listing.title}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 1152px"
                  className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                />

                {/* Image Zoom Icon */}
                <span className="absolute bottom-4 right-4 bg-black/60 text-white p-2.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 size={20} />
                </span>
              </button>

              {/* Previous Button */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={previousImage}
                    aria-label="Previous image"
                    className="absolute z-10 left-3 sm:left-5 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-800 p-2.5 sm:p-3 rounded-full shadow-lg transition hover:scale-110"
                  >
                    <ChevronLeft size={22} />
                  </button>

                  {/* Next Button */}
                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next image"
                    className="absolute z-10 right-3 sm:right-5 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-800 p-2.5 sm:p-3 rounded-full shadow-lg transition hover:scale-110"
                  >
                    <ChevronRight size={22} />
                  </button>

                  {/* Image Counter */}
                  <div className="absolute bottom-4 left-4 z-10 bg-black/60 text-white text-xs font-medium px-3 py-1.5 rounded-full">
                    {activeImage + 1} / {images.length}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              No Image Available
            </div>
          )}

          {/* Wishlist */}
          <button
            type="button"
            onClick={() => toggleWishlist(listing.id)}
            aria-label="Add to wishlist"
            className="absolute z-20 top-4 right-4 bg-white/90 hover:bg-white p-2.5 rounded-full shadow transition hover:scale-110"
          >
            <Heart
              size={20}
              className={
                wishlisted
                  ? "fill-primary text-primary"
                  : "text-gray-500"
              }
            />
          </button>

          {/* Listing Type */}
          <span className="absolute z-10 top-4 left-4 bg-primary text-white text-xs font-semibold px-3 py-1.5 rounded-full">
            {listing.listingType === "RENT" ? "For Rent" : "For Sale"}
          </span>
        </div>

        {/* ================= THUMBNAILS ================= */}

        {images.length > 1 && (
          <div className="flex gap-3 mb-7 overflow-x-auto pb-2">
            {images.map((img, i) => (
              <button
                type="button"
                key={`${img}-${i}`}
                onClick={() => setActiveImage(i)}
                aria-label={`View image ${i + 1}`}
                className={`relative w-24 h-20 sm:w-28 sm:h-20 rounded-xl overflow-hidden shrink-0 border-2 transition-all duration-200 ${
                  i === activeImage
                    ? "border-primary shadow-md scale-[1.03]"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Image
                  src={img}
                  alt={`${listing.title} ${i + 1}`}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {/* ================= DETAILS ================= */}

        <div className="grid lg:grid-cols-[1fr_340px] gap-8">

          {/* Left: Details */}
          <div>
            <span className="text-primary text-xs font-semibold uppercase tracking-wide">
              {CATEGORY_LABELS[listing.category] || listing.category}
            </span>

            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1 mb-2">
              {listing.title}
            </h1>

            <p className="text-gray-500 flex items-center gap-1.5 mb-4">
              <MapPin size={16} />
              {listing.address}
            </p>

            <p className="text-primary text-2xl font-bold mb-6">
              ৳{listing.price.toLocaleString()}

              {listing.listingType === "RENT" && (
                <span className="text-gray-400 text-sm font-normal">
                  {" "} /month
                </span>
              )}
            </p>

            <div className="flex flex-wrap gap-4 mb-6 border-y border-gray-200 py-4">
              {listing.bedroom && (
                <div className="flex items-center gap-2 text-gray-600 text-sm">
                  <BedDouble size={18} className="text-primary" />
                  {listing.bedroom} Bedrooms
                </div>
              )}

              {listing.bathroom && (
                <div className="flex items-center gap-2 text-gray-600 text-sm">
                  <Bath size={18} className="text-primary" />
                  {listing.bathroom} Bathrooms
                </div>
              )}

              {listing.areaSize && (
                <div className="flex items-center gap-2 text-gray-600 text-sm">
                  <Ruler size={18} className="text-primary" />
                  {listing.areaSize} sq ft
                </div>
              )}

              <div className="flex items-center gap-2 text-gray-600 text-sm">
                <BadgeCheck size={18} className="text-primary" />
                {listing.bachelorAllowed
                  ? "Bachelor Allowed"
                  : "Family Only"}
              </div>
            </div>

            <h2 className="font-semibold text-gray-900 mb-2">
              Description
            </h2>

            <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>

            {typeof listing.lat === "number" &&
              typeof listing.lng === "number" && (
                <div className="mt-8">
                  <h2 className="font-semibold text-gray-900 mb-3">
                    Location
                  </h2>

                  <StaticLocationMap
                    lat={listing.lat}
                    lng={listing.lng}
                    title={listing.title}
                  />
                </div>
              )}
          </div>

          {/* Right: Owner Card */}
          <aside className="h-fit bg-white border border-gray-100 rounded-2xl shadow-sm p-5 sticky top-20">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
              <div className="w-11 h-11 rounded-full bg-primary-light flex items-center justify-center text-primary font-bold">
                {listing.owner.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <p className="font-semibold text-gray-900 text-sm">
                  {listing.owner.name}
                </p>

                {listing.owner.verified ? (
                  <span className="flex items-center gap-1 text-xs text-primary">
                    <BadgeCheck size={13} />
                    Verified Owner
                  </span>
                ) : (
                  <span className="text-xs text-gray-400">
                    Not Verified
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <Button
                onClick={handleBookVisit}
                className="w-full bg-primary hover:bg-primary-dark text-white flex items-center justify-center gap-2"
              >
                <CalendarCheck size={18} />
                Book a Visit
              </Button>

              <Button
                onClick={handleMessageOwner}
                variant="outline"
                className="w-full border-primary text-primary hover:bg-primary-light flex items-center justify-center gap-2"
              >
                <MessageCircleMore size={18} />
                Message Owner
              </Button>
            </div>
          </aside>
        </div>
      </div>

      <Footer />

      {/* ================= FULL SCREEN IMAGE PREVIEW ================= */}

      {showImagePreview && images.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowImagePreview(false);
            }
          }}
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={() => setShowImagePreview(false)}
            aria-label="Close preview"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-[110] bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-full transition"
          >
            <X size={26} />
          </button>

          {/* Image Counter */}
          {images.length > 1 && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[110] text-white text-sm bg-white/10 px-4 py-2 rounded-full">
              {activeImage + 1} / {images.length}
            </div>
          )}

          {/* Previous */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={previousImage}
              aria-label="Previous image"
              className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-[110] bg-white/10 hover:bg-white/20 text-white p-2 sm:p-3 rounded-full transition"
            >
              <ChevronLeft size={28} />
            </button>
          )}

          {/* Full Image */}
          <div className="relative w-full max-w-6xl h-[75vh] sm:h-[85vh]">
            <Image
              key={images[activeImage]}
              src={images[activeImage]}
              alt={`${listing.title} - Full Preview`}
              fill
              priority
              sizes="100vw"
              className="object-contain"
            />
          </div>

          {/* Next */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-[110] bg-white/10 hover:bg-white/20 text-white p-2 sm:p-3 rounded-full transition"
            >
              <ChevronRight size={28} />
            </button>
          )}

          {/* Bottom Title */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 text-center text-white/80 text-xs sm:text-sm max-w-[80%]">
            {listing.title}
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {showBookingModal && (
        <BookVisitModal
          listingId={listing.id}
          onClose={() => setShowBookingModal(false)}
        />
      )}
    </main>
  );
}
