import React, { useContext, useEffect, useMemo, useState } from "react";
import "./ProfileUpdate.css";
import assets from "../../assets/assets";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../../config/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import upload from "../../lib/upload";
import { AppContext } from "../../context/AppContext";

const ProfileUpdate = () => {
  const navigate = useNavigate();
  const { setUserData } = useContext(AppContext);

  const [image, setImage] = useState(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [uid, setUid] = useState("");
  const [prevImage, setPrevImage] = useState("");
  const [saving, setSaving] = useState(false);

  const previewUrl = useMemo(
    () => (image ? URL.createObjectURL(image) : ""),
    [image]
  );

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUid(user.uid);
        try {
          const docRef = doc(db, "users", user.uid);
          const docSnap = await getDoc(docRef);
          const data = docSnap.data();

          if (data?.name) setName(data.name);
          if (data?.bio) setBio(data.bio);
          if (data?.avatar) setPrevImage(data.avatar);
        } catch (error) {
          console.error(error);
          toast.error("Failed to load profile details.");
        }
      } else {
        navigate("/");
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const profileUpdate = async (event) => {
    event.preventDefault();

    try {
      if (!prevImage && !image) {
        toast.error("Upload profile picture");
        return;
      }

      if (!uid) {
        toast.error("You must be signed in to update your profile.");
        return;
      }

      setSaving(true);
      const docRef = doc(db, "users", uid);

      if (image) {
        const imgUrl = await upload(image, "avatars");
        await updateDoc(docRef, {
          avatar: imgUrl,
          bio,
          name,
        });
        setPrevImage(imgUrl);
      } else {
        await updateDoc(docRef, {
          bio,
          name,
        });
      }

      const snap = await getDoc(docRef);
      setUserData(snap.data());
      toast.success("Profile updated");
      navigate("/chat");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile">
      <div className="profile-container">
        <form onSubmit={profileUpdate}>
          <h3>Profile Details</h3>
          <label htmlFor="avatar">
            <input
              onChange={(e) => setImage(e.target.files?.[0] || null)}
              type="file"
              id="avatar"
              accept=".png, .jpg, .jpeg, .webp, .gif"
              hidden
            />
            <img
              className="profile-pic"
              src={previewUrl || prevImage || assets.avatar_icon}
              alt="Profile preview"
            />
            upload profile image
          </label>
          <input
            onChange={(e) => setName(e.target.value)}
            value={name}
            type="text"
            placeholder="Your name"
            required
          />
          <textarea
            onChange={(e) => setBio(e.target.value)}
            value={bio}
            placeholder="Write Profile Bio"
            required
          ></textarea>
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
        <img
          className="profile-logo"
          src={previewUrl || prevImage || assets.logo_icon}
          alt="Profile avatar"
        />
      </div>
    </div>
  );
};

export default ProfileUpdate;
