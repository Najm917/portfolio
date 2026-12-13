// src/appwrite/auth.js
import conf from "../conf/conf.js";
import { Client, Account, ID, Databases, Storage, Query } from "appwrite";

export class AuthService {
  client = new Client();
  account;
  databases;
  storage;

  constructor() {
    this.client
      .setEndpoint(conf.appwriteUrl)
      .setProject(conf.appwriteProjectId);

    this.account = new Account(this.client);
    this.databases = new Databases(this.client);
    this.storage = new Storage(this.client);
  }

  // Mobile number normalize helper (spaces/dashes hatane ke liye)
  normalizeMobile(mobile) {
    return String(mobile || "")
      .replace(/[\s-]/g, "")
      .trim();
  }

  // 1. Register (Name + Email + Mobile + Password -> 1-time change allowed later)
  async createAccount({ email, password, name, mobile }) {
    try {
      const cleanMobile = this.normalizeMobile(mobile);

      // Check karein ki mobile number pehle se registered toh nahi hai
      if (cleanMobile) {
        const existing = await this.databases.listDocuments(
          conf.appwriteDatabaseId,
          conf.appwriteCollectionId,
          [Query.equal("mobile", cleanMobile)],
        );
        if (existing.documents.length > 0) {
          throw new Error("This mobile number is already registered.");
        }
      }

      const userAccount = await this.account.create(
        ID.unique(),
        email.trim(),
        password,
        name.trim(),
      );

      if (userAccount) {
        await this.login({ identifier: email.trim(), password });
        await this.ensureUserProfile(userAccount.$id, {
          email: email.trim(),
          mobile: cleanMobile,
        });
        return await this.getFullUserProfile();
      }
      return userAccount;
    } catch (error) {
      throw error;
    }
  }

  // 2. Login via Email OR Mobile Number + Password
  async login({ identifier, password }) {
    try {
      try {
        await this.account.deleteSession("current");
      } catch {}

      let loginEmail = String(identifier || "").trim();

      // Agar input me '@' nahi hai, toh Mobile Number se Email dhoondhein
      if (!loginEmail.includes("@")) {
        const cleanMobile = this.normalizeMobile(loginEmail);
        const res = await this.databases.listDocuments(
          conf.appwriteDatabaseId,
          conf.appwriteCollectionId,
          [Query.equal("mobile", cleanMobile)],
        );

        if (res.documents.length === 0 || !res.documents[0].email) {
          throw new Error("No account found with this mobile number.");
        }
        loginEmail = res.documents[0].email;
      }

      await this.account.createEmailPasswordSession(loginEmail, password);
      const user = await this.getCurrentUser();
      if (user) {
        await this.ensureUserProfile(user.$id, { email: user.email });
      }
      return await this.getFullUserProfile();
    } catch (error) {
      throw error;
    }
  }

  // 3. Send Email OTP
  async sendEmailOTP(email) {
    try {
      const token = await this.account.createEmailToken(ID.unique(), email);
      return token.userId;
    } catch (error) {
      throw error;
    }
  }

  // 4. Verify Email OTP & Create Session
  async verifyEmailOTP({ userId, secret }) {
    try {
      try {
        await this.account.deleteSession("current");
      } catch {}

      await this.account.createSession(userId, secret);
      const user = await this.getCurrentUser();
      if (user) {
        await this.ensureUserProfile(user.$id, { email: user.email });
      }
      return await this.getFullUserProfile();
    } catch (error) {
      throw error;
    }
  }

  // 5. Get Logged-in Auth User
  async getCurrentUser() {
    try {
      return await this.account.get();
    } catch {
      return null;
    }
  }

  // 6. Ensure Profile Row Exists (Register par mobileLocked: false rakhein)
  async ensureUserProfile(userId, extra = {}) {
    try {
      const res = await this.databases.listDocuments(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        [Query.equal("userId", userId)],
      );

      if (res.documents.length > 0) {
        const doc = res.documents[0];
        const patch = {};

        if (extra.email && !doc.email) {
          patch.email = extra.email;
        }
        // Register ke time initial mobile save karein, par mobileLocked false hi rakhein
        if (extra.mobile && !doc.mobile) {
          patch.mobile = extra.mobile;
          patch.mobileLocked = false;
        }

        if (Object.keys(patch).length > 0) {
          return await this.databases.updateDocument(
            conf.appwriteDatabaseId,
            conf.appwriteCollectionId,
            doc.$id,
            patch,
          );
        }
        return doc;
      }

      return await this.databases.createDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        ID.unique(),
        {
          userId,
          email: extra.email || "",
          avatarId: "",
          mobile: extra.mobile || "",
          mobileLocked: false, // 1 baar baad me change karne ke liye unlocked
          dob: "",
          dobLocked: false,
        },
      );
    } catch (error) {
      console.error("ensureUserProfile error:", error);
      return null;
    }
  }

  // 7. Get Combined Auth + Profile Data + Avatar URL
  async getFullUserProfile() {
    try {
      const user = await this.getCurrentUser();
      if (!user) return null;

      const profile = await this.ensureUserProfile(user.$id, {
        email: user.email,
      });
      let avatarUrl = "";

      if (profile?.avatarId) {
        avatarUrl = this.getAvatarPreview(profile.avatarId);
      }

      return {
        ...user,
        profileDocId: profile?.$id || null,
        avatarId: profile?.avatarId || "",
        avatarUrl,
        mobile: profile?.mobile || "",
        mobileLocked: Boolean(profile?.mobileLocked),
        dob: profile?.dob || "",
        dobLocked: Boolean(profile?.dobLocked),
      };
    } catch {
      return null;
    }
  }

  // 8. Upload Avatar Image
  async uploadAvatar(file) {
    try {
      return await this.storage.createFile(
        conf.appwriteBucketId,
        ID.unique(),
        file,
      );
    } catch (error) {
      throw error;
    }
  }

  // 9. Get Avatar Preview URL
  getAvatarPreview(fileId) {
    if (!fileId) return "";
    return this.storage.getFileView(conf.appwriteBucketId, fileId).toString();
  }

  // 10. Update Profile (Mobile sirf tab lock hoga jab user usko change/set karega)
  async updateUserProfile({ name, avatarFile, mobile, dob }) {
    try {
      const current = await this.getFullUserProfile();
      if (!current) throw new Error("User not logged in");

      if (name && name.trim() !== current.name) {
        await this.account.updateName(name.trim());
      }

      let newAvatarId = current.avatarId;
      if (avatarFile) {
        const uploaded = await this.uploadAvatar(avatarFile);
        newAvatarId = uploaded.$id;
      }

      const updatePayload = {
        avatarId: newAvatarId,
        email: current.email,
      };

      const cleanNewMobile = this.normalizeMobile(mobile);

      // Agar mobile abhi locked nahi hai aur user ne naya mobile number dala hai
      if (
        !current.mobileLocked &&
        cleanNewMobile &&
        cleanNewMobile !== current.mobile
      ) {
        // Check karein ki naya number kisi aur account me toh use nahi ho raha
        const existing = await this.databases.listDocuments(
          conf.appwriteDatabaseId,
          conf.appwriteCollectionId,
          [Query.equal("mobile", cleanNewMobile)],
        );
        if (existing.documents.length > 0) {
          throw new Error(
            "This mobile number is already linked to another account.",
          );
        }

        updatePayload.mobile = cleanNewMobile;
        updatePayload.mobileLocked = true; // Ab permanently lock ho jayega
      }

      // DOB: 1 baar set hote hi permanently lock
      if (!current.dobLocked && dob && dob.trim() !== "") {
        updatePayload.dob = dob.trim();
        updatePayload.dobLocked = true;
      }

      if (current.profileDocId) {
        await this.databases.updateDocument(
          conf.appwriteDatabaseId,
          conf.appwriteCollectionId,
          current.profileDocId,
          updatePayload,
        );
      }

      return await this.getFullUserProfile();
    } catch (error) {
      throw error;
    }
  }

  // 11. Logout
  async logout() {
    try {
      await this.account.deleteSessions();
    } catch (error) {
      console.error("Logout error:", error);
    }
  }
}

const authService = new AuthService();
export default authService;
