import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { auth, db } from "../config/firebase";
import { doc, getDoc, onSnapshot, updateDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

export const AppContext = createContext();

const AppContextProvider = (props) => {
  const [userData, setUserData] = useState(null);
  const [chatData, setChatData] = useState(null);
  const [messagesId, setMessagesId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatuser, setChatUser] = useState(null);

  const navigate = useNavigate();
  const lastSeenIntervalRef = useRef(null);
  const userUnsubRef = useRef(null);
  const navigatedUidRef = useRef(null);
  const [chatVisible, setChatVisible] = useState(false);
  const [profileVisible, setProfileVisible] = useState(false);

  const clearUserData = useCallback(() => {
    if (userUnsubRef.current) {
      userUnsubRef.current();
      userUnsubRef.current = null;
    }
    if (lastSeenIntervalRef.current) {
      clearInterval(lastSeenIntervalRef.current);
      lastSeenIntervalRef.current = null;
    }
    navigatedUidRef.current = null;
    setUserData(null);
    setChatData(null);
    setChatUser(null);
    setMessagesId(null);
    setMessages([]);
    setChatVisible(false);
    setProfileVisible(false);
  }, []);

  const loadUserData = useCallback(
    (uid) => {
      if (userUnsubRef.current) {
        userUnsubRef.current();
        userUnsubRef.current = null;
      }
      if (lastSeenIntervalRef.current) {
        clearInterval(lastSeenIntervalRef.current);
        lastSeenIntervalRef.current = null;
      }

      const userRef = doc(db, "users", uid);

      userUnsubRef.current = onSnapshot(
        userRef,
        async (userSnap) => {
          const data = userSnap.data();
          if (!data) return;

          setUserData(data);

          if (navigatedUidRef.current !== uid) {
            navigatedUidRef.current = uid;
            if (window.location.pathname !== "/profile") {
              navigate(data.avatar && data.name ? "/chat" : "/profile");
            }

            try {
              await updateDoc(userRef, { lastSeen: Date.now() });
            } catch (error) {
              console.error("Failed to update lastSeen:", error);
            }

            lastSeenIntervalRef.current = setInterval(async () => {
              if (!auth.currentUser) return;
              try {
                await updateDoc(userRef, { lastSeen: Date.now() });
              } catch (error) {
                console.error("Failed to update lastSeen:", error);
              }
            }, 60000);
          }
        },
        (error) => {
          console.error("Failed to load user data:", error);
        }
      );
    },
    [navigate]
  );

  useEffect(() => {
    const uid = userData?.id;
    if (!uid) return;

    const chatRef = doc(db, "chats", uid);
    const unsub = onSnapshot(
      chatRef,
      async (res) => {
        const chatItems = res.data()?.chatData || [];
        const tempData = [];
        for (const item of chatItems) {
          const userSnap = await getDoc(doc(db, "users", item.rId));
          tempData.push({ ...item, userData: userSnap.data() });
        }
        const sorted = tempData.sort((a, b) => b.updatedAt - a.updatedAt);
        setChatData(sorted);
        setChatUser((prev) =>
          prev ? sorted.find((c) => c.messageId === prev.messageId) || prev : prev
        );
      },
      (error) => {
        console.error("Failed to load chat data:", error);
      }
    );

    return () => unsub();
  }, [userData?.id]);

  useEffect(() => {
    const rId = chatuser?.rId;
    if (!rId) return;

    return onSnapshot(
      doc(db, "users", rId),
      (snap) => {
        const data = snap.data();
        if (!data) return;
        setChatUser((prev) => (prev?.rId === rId ? { ...prev, userData: data } : prev));
        setChatData((prev) =>
          prev ? prev.map((c) => (c.rId === rId ? { ...c, userData: data } : c)) : prev
        );
      },
      (error) => {
        console.error("Failed to watch chat user:", error);
      }
    );
  }, [chatuser?.rId]);

  useEffect(() => {
    return () => {
      if (userUnsubRef.current) userUnsubRef.current();
      if (lastSeenIntervalRef.current) clearInterval(lastSeenIntervalRef.current);
    };
  }, []);

  const value = {
    userData,
    setUserData,
    chatData,
    setChatData,
    loadUserData,
    clearUserData,
    messages,
    setMessages,
    messagesId,
    setMessagesId,
    chatuser,
    setChatUser,
    chatVisible,
    setChatVisible,
    profileVisible,
    setProfileVisible
  };

  return (
    <AppContext.Provider value={value}>
      {props.children}
    </AppContext.Provider>
  );
};

export default AppContextProvider;
