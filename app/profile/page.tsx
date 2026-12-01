"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import Swal from "sweetalert2";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  Camera,
  BadgeCheck,
  Mail,
  Phone,
  User as UserIcon,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Home,
  CalendarCheck,
  Heart,
  LayoutDashboard,
  MessageCircleMore,
  Bell,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useWishlistStore } from "@/src/store/wishlistStore";

type Role = "TENANT" | "OWNER" | "ADMIN";

type Profile = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string | null;
  bio: string | null;
  role: Role;
  verified: boolean;
  createdAt: string;
  hasPassword: boolean;
  stats: { listings: number; visitRequests: number };
};

const ROLE_STYLES: Record<Role, { label: string; className: string }> = {
  TENANT: { label: "Tenant", className: "bg-sky-100 text-sky-700" },
  OWNER: { label: "Owner", className: "bg-emerald-100 text-emerald-700" },
  ADMIN: { label: "Admin", className: "bg-amber-100 text-amber-700" },
};

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);

  return (
    <div>
      <label className="text-sm font-medium text-gray-700 mb-1.5 block">
        {label}
      </label>
      <div className="flex items-center border border-gray-200 rounded-lg px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition">
        <Lock size={16} className="text-gray-400 mr-2 shrink-0" />
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full py-2.5 text-sm outline-none bg-transparent"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? "Hide password" : "Show password"}
          className="text-gray-400 hover:text-gray-600 shrink-0"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { status, update } = useSession();
  const wishlistCount = useWishlistStore((s) => s.wishlist.length);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"profile" | "security">("profile");

  // Profile form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?redirect=/profile");
    }
  }, [status, router]);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/profile");
      if (!res.ok) throw new Error("Failed");
      const data: Profile = await res.json();
      setProfile(data);
      setName(data.name);
      setPhone(data.phone ?? "");
      setBio(data.bio ?? "");
      setImage(data.image);
    } catch {
      Swal.fire({
        icon: "error",
        title: "Could not load profile",
        confirmButtonColor: "#16A34A",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") loadProfile();
  }, [status, loadProfile]);

  const isDirty =
    profile !== null &&
    (name !== profile.name ||
      phone !== (profile.phone ?? "") ||
      bio !== (profile.bio ?? "") ||
      image !== profile.image);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      Swal.fire({
        icon: "warning",
        title: "Please choose an image file",
        confirmButtonColor: "#16A34A",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      Swal.fire({
        icon: "warning",
        title: "Image is too large",
        text: "Please choose a photo under 5 MB.",
        confirmButtonColor: "#16A34A",
      });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append(
        "upload_preset",
        process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!
      );

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData }
      );
      const data = await res.json();
      if (!data.secure_url) throw new Error("Upload failed");

      setImage(data.secure_url);
    } catch {
      Swal.fire({
        icon: "error",
        title: "Upload failed",
        text: "Could not upload your photo. Please try again.",
        confirmButtonColor: "#16A34A",
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleDiscard = () => {
    if (!profile) return;
    setName(profile.name);
    setPhone(profile.phone ?? "");
    setBio(profile.bio ?? "");
    setImage(profile.image);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !isDirty || saving) return;

    setSaving(true);
    try {
      const body: Record<string, unknown> = { name, phone, bio };
      if (image !== profile.image) body.image = image;

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        Swal.fire({
          icon: "error",
          title: "Could not save",
          text: data.error || "Something went wrong.",
          confirmButtonColor: "#16A34A",
        });
        return;
      }

      setProfile({
        ...profile,
        name: data.name,
        phone: data.phone,
        bio: data.bio,
        image: data.image,
      });
      setName(data.name);
      setPhone(data.phone ?? "");
      setBio(data.bio ?? "");
      setImage(data.image);

      // Navbar er name/pic update
      await update({ name: data.name, image: data.image });

      Swal.fire({
        icon: "success",
        title: "Profile updated",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Something went wrong",
        confirmButtonColor: "#16A34A",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (newPassword.length < 6) {
      Swal.fire({
        icon: "warning",
        title: "Password too short",
        text: "Use at least 6 characters.",
        confirmButtonColor: "#16A34A",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      Swal.fire({
        icon: "warning",
        title: "Passwords don't match",
        text: "Please re-enter the same new password.",
        confirmButtonColor: "#16A34A",
      });
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        Swal.fire({
          icon: "error",
          title: "Could not change password",
          text: data.error || "Something went wrong.",
          confirmButtonColor: "#16A34A",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setProfile({ ...profile, hasPassword: true });

      Swal.fire({
        icon: "success",
        title: profile.hasPassword ? "Password changed" : "Password set",
        text: "You can now log in with your email and password.",
        confirmButtonColor: "#16A34A",
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Something went wrong",
        confirmButtonColor: "#16A34A",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  // Loading skeleton
  if (status === "loading" || loading || !profile) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-1">
          <div className="bg-gradient-to-b from-primary-light/70 to-gray-50">
            <div className="max-w-5xl mx-auto px-4 md:px-8 pt-10 pb-8 animate-pulse">
              <div className="bg-white border border-gray-100 rounded-3xl p-7 flex items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-gray-200 shrink-0" />
                <div className="space-y-3 flex-1">
                  <div className="h-6 w-56 bg-gray-200 rounded" />
                  <div className="h-4 w-32 bg-gray-100 rounded" />
                </div>
              </div>
            </div>
          </div>
          <div className="max-w-5xl mx-auto px-4 md:px-8 animate-pulse">
            <div className="grid lg:grid-cols-[320px_1fr] gap-6">
              <div className="h-80 bg-gray-100 rounded-2xl" />
              <div className="h-96 bg-gray-100 rounded-2xl" />
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const roleStyle = ROLE_STYLES[profile.role];
  const memberSince = new Date(profile.createdAt).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });

  const avatar = image ? (
    <Image
      src={image}
      alt={name || "Profile photo"}
      width={96}
      height={96}
      className="w-24 h-24 rounded-full object-cover ring-4 ring-primary-light bg-white"
    />
  ) : (
    <div className="w-24 h-24 rounded-full ring-4 ring-primary-light bg-primary-light flex items-center justify-center text-primary text-3xl font-bold">
      {(name || profile.email).charAt(0).toUpperCase()}
    </div>
  );

  const quickLinks = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Messages", href: "/messages", icon: MessageCircleMore },
    { label: "Notifications", href: "/notifications", icon: Bell },
       { label: "Wishlist", href: "/wishlist", icon: Heart },
    ...(!profile.verified
      ? [{ label: "Get Verified", href: "/verification", icon: BadgeCheck }]
      : []),
    ...(profile.role === "ADMIN"
      ? [{ label: "Admin Panel", href: "/admin", icon: ShieldCheck }]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1">
        {/* Header: soft green background + white profile card (kono overlap nai) */}
        <section className="relative overflow-hidden bg-gradient-to-b from-primary-light/70 via-primary-light/30 to-gray-50">
          <div className="absolute -top-24 -right-16 w-80 h-80 bg-primary-light rounded-full blur-3xl opacity-70 pointer-events-none" />
          <div className="absolute -bottom-24 -left-16 w-72 h-72 bg-primary-light rounded-full blur-3xl opacity-50 pointer-events-none" />

          <div className="relative max-w-5xl mx-auto px-4 md:px-8 pt-10 pb-8">
            <div className="bg-white border border-gray-100 rounded-3xl shadow-sm p-5 sm:p-7 flex flex-col sm:flex-row items-center gap-5 sm:gap-7">
              {/* Avatar */}
              <div className="relative shrink-0">
                {avatar}
                <label
                  className={`absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary hover:bg-primary-dark text-white flex items-center justify-center shadow ring-2 ring-white cursor-pointer transition ${
                    uploading ? "pointer-events-none opacity-80" : ""
                  }`}
                  title="Change photo"
                >
                  {uploading ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Camera size={15} />
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Name + badges */}
              <div className="min-w-0 text-center sm:text-left">
                <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight truncate">
                  {profile.name}
                </h1>
                <p className="text-sm text-gray-400 mt-0.5">
                  Member since {memberSince}
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${roleStyle.className}`}
                  >
                    {roleStyle.label}
                  </span>
                  {profile.verified ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary-light px-2.5 py-1 rounded-full">
                      <BadgeCheck size={13} /> Verified
                    </span>
                  ) : (
                    <Link
  href="/verification"
  className="text-xs font-medium text-amber-700 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-full transition"
>
  Not verified · Get verified
</Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-4 md:px-8 pb-12">
          <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Stats */}
              <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="mx-auto w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center mb-1.5">
                      <Home size={16} className="text-primary" />
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {profile.stats.listings}
                    </p>
                    <p className="text-[11px] text-gray-400">Listings</p>
                  </div>
                  <div>
                    <div className="mx-auto w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center mb-1.5">
                      <CalendarCheck size={16} className="text-primary" />
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {profile.stats.visitRequests}
                    </p>
                    <p className="text-[11px] text-gray-400">Visits</p>
                  </div>
                  <div>
                    <div className="mx-auto w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center mb-1.5">
                      <Heart size={16} className="text-primary" />
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {wishlistCount}
                    </p>
                    <p className="text-[11px] text-gray-400">Saved</p>
                  </div>
                </div>

                <div className="mt-5 pt-5 border-t border-gray-100 space-y-3 text-sm">
                  <div className="flex items-center gap-2.5 text-gray-600 min-w-0">
                    <Mail size={15} className="text-gray-400 shrink-0" />
                    <span className="truncate">{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-gray-600">
                    <Phone size={15} className="text-gray-400 shrink-0" />
                    <span>{profile.phone || "No phone added"}</span>
                  </div>
                </div>

                {profile.bio && (
                  <p className="mt-4 pt-4 border-t border-gray-100 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                    {profile.bio}
                  </p>
                )}
              </div>

              {/* Quick Links */}
              <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-2">
                {quickLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-primary-light hover:text-primary transition"
                    >
                      <Icon size={17} />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Right Column */}
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm">
              <div className="flex gap-2 px-5 pt-2 border-b border-gray-100">
                <button
                  type="button"
                  onClick={() => setTab("profile")}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition ${
                    tab === "profile"
                      ? "border-primary text-primary"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => setTab("security")}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition ${
                    tab === "security"
                      ? "border-primary text-primary"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Security
                </button>
              </div>

              {/* Profile Tab */}
              {tab === "profile" && (
                <form onSubmit={handleSave} className="p-6 space-y-5">
                  <div>
                    <h2 className="font-bold text-gray-900">Personal Information</h2>
                    <p className="text-sm text-gray-400 mt-0.5">
                      This information is visible to owners and tenants you chat with.
                    </p>
                  </div>

                  {image && (
                    <button
                      type="button"
                      onClick={() => setImage(null)}
                      className="flex items-center gap-1.5 text-xs text-red-500 hover:underline"
                    >
                      <Trash2 size={13} /> Remove profile photo
                    </button>
                  )}

                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                      Full Name
                    </label>
                    <div className="flex items-center border border-gray-200 rounded-lg px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition">
                      <UserIcon size={16} className="text-gray-400 mr-2 shrink-0" />
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={60}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full py-2.5 text-sm outline-none bg-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                      Email
                    </label>
                    <div className="flex items-center border border-gray-200 bg-gray-50 rounded-lg px-3">
                      <Mail size={16} className="text-gray-400 mr-2 shrink-0" />
                      <input
                        type="email"
                        value={profile.email}
                        disabled
                        className="w-full py-2.5 text-sm outline-none bg-transparent text-gray-500 cursor-not-allowed"
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      Email cannot be changed.
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                      Phone Number
                    </label>
                    <div className="flex items-center border border-gray-200 rounded-lg px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition">
                      <Phone size={16} className="text-gray-400 mr-2 shrink-0" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full py-2.5 text-sm outline-none bg-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                      Bio
                    </label>
                    <textarea
                      rows={4}
                      maxLength={300}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tell others a little about yourself..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition resize-none"
                    />
                    <p className="text-xs text-gray-400 mt-1 text-right">
                      {bio.length}/300
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={!isDirty || saving || uploading}
                      className="bg-primary hover:bg-primary-dark text-white disabled:opacity-50"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </Button>
                    {isDirty && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={handleDiscard}
                        className="text-gray-500"
                      >
                        Discard
                      </Button>
                    )}
                  </div>
                </form>
              )}

              {/* Security Tab */}
              {tab === "security" && (
                <form onSubmit={handlePasswordChange} className="p-6 space-y-5">
                  <div>
                    <h2 className="font-bold text-gray-900">
                      {profile.hasPassword ? "Change Password" : "Set a Password"}
                    </h2>
                    <p className="text-sm text-gray-400 mt-0.5">
                      {profile.hasPassword
                        ? "Use a strong password that you don't use elsewhere."
                        : "You signed up with Google. Set a password to also log in with your email."}
                    </p>
                  </div>

                  {profile.hasPassword && (
                    <PasswordField
                      label="Current Password"
                      value={currentPassword}
                      onChange={setCurrentPassword}
                      placeholder="Enter current password"
                      autoComplete="current-password"
                    />
                  )}

                  <PasswordField
                    label="New Password"
                    value={newPassword}
                    onChange={setNewPassword}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                  />

                  <PasswordField
                    label="Confirm New Password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                  />

                  <Button
                    type="submit"
                    disabled={
                      changingPassword ||
                      !newPassword ||
                      !confirmPassword ||
                      (profile.hasPassword && !currentPassword)
                    }
                    className="bg-primary hover:bg-primary-dark text-white disabled:opacity-50"
                  >
                    {changingPassword
                      ? "Updating..."
                      : profile.hasPassword
                      ? "Update Password"
                      : "Set Password"}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}