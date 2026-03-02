import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema(
  {
    posterConfirmed: { type: Boolean, default: false },
    facebookAccount1Link: { type: String, default: "" },
    facebookAccount2Link: { type: String, default: "" },
    instagramPage1Link: { type: String, default: "" },
    instagramPage2Link: { type: String, default: "" },
    quoraLinks: { type: [String], default: () => Array(4).fill("") },
    redditLinks: { type: [String], default: () => Array(4).fill("") },
    facebookGroupLinks: { type: [String], default: () => Array(10).fill("") },
    optionalPromoLink: { type: String, default: "" },
    optionalPlatform: {
      type: String,
      enum: ["", "instagram", "linkedin"],
      default: ""
    }
  },
  { _id: false }
);

const internSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    internId: { type: String, required: true, unique: true, index: true },
    password: { type: String, required: true },
    credentialsActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    credentialExpiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 72 * 60 * 60 * 1000)
    },
    timerStartedAt: { type: Date, default: null },
    timerExpiresAt: { type: Date, default: null },
    hasAccepted: { type: Boolean, default: false },
    submittedAt: { type: Date, default: null },
    isCompleted: { type: Boolean, default: false },
    submission: {
      type: submissionSchema,
      default: () => ({})
    }
  },
  {
    versionKey: false
  }
);

internSchema.pre("save", function setCredentialExpiry(next) {
  if (!this.credentialExpiresAt && this.createdAt) {
    this.credentialExpiresAt = new Date(new Date(this.createdAt).getTime() + 72 * 60 * 60 * 1000);
  }
  next();
});

const Intern = mongoose.models.Intern || mongoose.model("Intern", internSchema);

export default Intern;
