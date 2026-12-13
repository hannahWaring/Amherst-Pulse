import React, { useEffect, useRef, useState } from "react";
import {
  Upload,
  NotebookText,
  X,
  Search,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Check,
  Globe2,
  LockKeyhole,
  UserRoundPlus,
} from "lucide-react";
import { apiJson, readAuthSession } from "../../api";

const phases = ["Basic Info", "Add Pins", "Sharing"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function CreateCollection({ onClose, mode = "create", collection, onSave }) {
  const isEditing = mode === "edit";
  const session = readAuthSession();
  const canManageMembers = Boolean(
    isEditing &&
    collection?.id &&
    collection?.owner_id &&
    session?.access_token &&
    collection.owner_id === session.user?.id
  );
  const membersPath = canManageMembers ? `/collections/${collection.id}/members` : null;

  const initialValues = useRef({
    title: collection?.title ?? "",
    description: collection?.description ?? "",
    image: collection?.image_url ?? "",
    pinKeys: collection?.pins.map((pin) => pin.key ?? `${collection.id}-${pin.id}`) ?? [],
    visibility: collection?.visibility ?? "private",
  }).current;

  const [phase, setPhase] = useState(0);
  const [title, setTitle] = useState(initialValues.title);
  const [description, setDescription] = useState(initialValues.description);
  const [image, setImage] = useState(initialValues.image);
  const [imageFile, setImageFile] = useState(null);
  const [pinQuery, setPinQuery] = useState("");
  const [selectedPins, setSelectedPins] = useState(initialValues.pinKeys);
  const [visibility, setVisibility] = useState(initialValues.visibility);
  const [collaboratorQuery, setCollaboratorQuery] = useState("");
  const [memberRole, setMemberRole] = useState("collaborator");
  const [pendingMembers, setPendingMembers] = useState([]);
  const [savedMembers, setSavedMembers] = useState([]);
  const [memberListVersion, setMemberListVersion] = useState(0);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [memberListError, setMemberListError] = useState("");
  const [memberAddError, setMemberAddError] = useState("");
  const [memberNotice, setMemberNotice] = useState("");
  const [createdCollection, setCreatedCollection] = useState(null);
  const [linkedPinIds, setLinkedPinIds] = useState([]);
  const [availablePins, setAvailablePins] = useState([]);
  const [pinLoadError, setPinLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const isBusy = isSaving || isAddingMember;
  const isCollectionAlreadyCreated = Boolean(createdCollection);

  useEffect(() => {
    let isCurrent = true;

    apiJson("/pins/mine")
      .then((pins) => {
        if (isCurrent) setAvailablePins(pins.map((pin) => ({ ...pin, key: pin.id })));
      })
      .catch((error) => {
        if (isCurrent) setPinLoadError(error.message);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (!membersPath || phase !== phases.indexOf("Sharing")) return undefined;

    let isCurrent = true;
    setIsLoadingMembers(true);
    setMemberListError("");

    apiJson(membersPath)
      .then((members) => {
        if (!Array.isArray(members)) throw new Error("Unexpected member list response.");
        if (isCurrent) setSavedMembers(members);
      })
      .catch((error) => {
        if (isCurrent) setMemberListError(error.message || "Could not load members.");
      })
      .finally(() => {
        if (isCurrent) setIsLoadingMembers(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [membersPath, phase, memberListVersion]);

  const filteredPins = availablePins.filter((pin) =>
    `${pin.title} ${pin.location_name ?? ""}`.toLowerCase().includes(pinQuery.trim().toLowerCase())
  );

  const hasUnsavedChanges =
    title !== initialValues.title ||
    description !== initialValues.description ||
    image !== initialValues.image ||
    visibility !== initialValues.visibility ||
    ((!isEditing || canManageMembers) && Boolean(collaboratorQuery.trim())) ||
    (!isEditing && pendingMembers.length > 0) ||
    JSON.stringify([...selectedPins].sort()) !== JSON.stringify([...initialValues.pinKeys].sort());

  const notifySaved = (savedCollection, addedPinIds) => {
    onSave?.({
      ...collection,
      ...savedCollection,
      image_url: savedCollection.image_url ?? collection?.image_url ?? null,
      pins: [
        ...(collection?.pins ?? []),
        ...availablePins.filter((pin) => addedPinIds.includes(pin.id)),
      ],
    });
  };

  const handleClose = () => {
    if (isBusy) return;

    if (createdCollection) {
      if (!window.confirm("This collection is already saved. Close without retrying any remaining changes?")) {
        return;
      }
      notifySaved(createdCollection, linkedPinIds);
      onClose();
      return;
    }

    if (!hasUnsavedChanges || window.confirm("You have unsaved changes. Are you sure you want to exit?")) {
      onClose();
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!IMAGE_TYPES.includes(file.type)) {
      setSaveError("Cover photo must be a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setSaveError("Cover photo must be 5 MB or smaller.");
      return;
    }

    setSaveError("");
    setImageFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleNext = () => {
    setSaveError("");
    if (phase < phases.length - 1) setPhase((prevPhase) => prevPhase + 1);
  };

  const handleBack = () => {
    setSaveError("");
    setPhase((prevPhase) => prevPhase - 1);
  };

  const buildCollectionRequest = () => {
    if (!imageFile) {
      return {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          visibility,
        }),
      };
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("visibility", visibility);
    formData.append("image", imageFile);
    return { body: formData };
  };

  const handleQueueMember = () => {
    const username = collaboratorQuery.trim();
    if (!username) return;

    if (pendingMembers.some((member) => member.username === username)) {
      setSaveError(`${username} is already on the list.`);
      return;
    }

    setPendingMembers((current) => [...current, { username, role: memberRole }]);
    setCollaboratorQuery("");
    setSaveError("");
  };

  const handleAddExistingMember = async () => {
    const username = collaboratorQuery.trim();
    if (!membersPath || !username || isBusy) return;

    setIsAddingMember(true);
    setMemberAddError("");
    setMemberNotice("");
    setSaveError("");

    try {
      await apiJson(membersPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, role: memberRole }),
      });
      setCollaboratorQuery("");
      setMemberNotice(`${username} was added to this collection.`);
      setMemberListVersion((version) => version + 1);
    } catch (error) {
      setMemberAddError(error.message || "Could not add member.");
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleSave = async () => {
    if (isBusy) return;
    setSaveError("");

    if ((!isEditing || canManageMembers) && collaboratorQuery.trim()) {
      setSaveError("Click Add for the username, or clear the field before saving.");
      return;
    }

    if (title.trim().length < 3 || title.trim().length > 200) {
      setSaveError("Collection title must be between 3 and 200 characters.");
      return;
    }

    setIsSaving(true);

    try {
      const savedCollection = createdCollection ?? await apiJson(
        isEditing ? `/collections/${collection.id}` : "/collections",
        {
          method: isEditing ? "PATCH" : "POST",
          ...buildCollectionRequest(),
        }
      );

      if (!isEditing) setCreatedCollection(savedCollection);

      const existingPinIds = new Set((collection?.pins ?? []).map((pin) => pin.id));
      const pinsToAdd = selectedPins.filter((pinId) =>
        !existingPinIds.has(pinId) && !linkedPinIds.includes(pinId)
      );

      const pinResults = await Promise.allSettled(
        pinsToAdd.map((pinId) =>
          apiJson(`/collections/${savedCollection.id}/addPin`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pin_id: pinId }),
          })
        )
      );

      const addedPinIds = [
        ...linkedPinIds,
        ...pinsToAdd.filter((_, index) => pinResults[index].status === "fulfilled"),
      ];
      setLinkedPinIds(addedPinIds);

      const errors = [];
      if (pinResults.some((result) => result.status === "rejected")) {
        errors.push("Some pins could not be added.");
      }

      if (!isEditing) {
        const memberResults = await Promise.allSettled(
          pendingMembers.map((member) =>
            apiJson(`/collections/${savedCollection.id}/members`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(member),
            })
          )
        );

        const failedMembers = pendingMembers.filter((member, index) => {
          const result = memberResults[index];
          if (result.status === "fulfilled") return false;
          errors.push(`${member.username}: ${result.reason?.message || "Could not add member."}`);
          return true;
        });
        setPendingMembers(failedMembers);
      }

      if (errors.length > 0) {
        setSaveError(`Collection saved. ${errors.join(" ")} You can retry the remaining changes.`);
        return;
      }

      notifySaved(savedCollection, addedPinIds);
      setPhase(0);
      onClose();
    } catch (requestError) {
      setSaveError(requestError.message || "The collection could not be saved.");
    } finally {
      setIsSaving(false);
    }
  };

  function phase1() {
    return (
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-[#F8F6FF] p-5">
          <label className="relative flex h-48 cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border-2 border-dashed border-violet-200 bg-white">
            {image ? (
              <img
                src={image}
                alt="Collection cover preview"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <Upload className="h-10 w-10 text-violet-500" />
            )}
            <span className="relative rounded-lg bg-white/90 px-3 py-2 text-sm font-medium text-violet-700">
              {image ? "Change cover photo" : "Upload cover photo"}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload a collection cover photo"
              onChange={handleImageChange}
              className="sr-only"
            />
          </label>
          <p className="mt-3 text-xs text-slate-400">
            Upload a cover photo for your collection.
          </p>
        </div>

        <div className="flex flex-col gap-5 py-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#1f2757]">
              Collection Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Study Spots on Campus"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#1f2757]">
              Description
            </label>
            <textarea
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What's your collection all about?"
              className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>
        </div>
      </div>
    );
  }

  function phase2() {
    return (
      <div className="mt-2">
        <label
          className="mb-2 block text-sm font-semibold text-[#1f2757]"
          htmlFor="collection-pin-search"
        >
          Search My Pins
        </label>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            id="collection-pin-search"
            type="search"
            value={pinQuery}
            onChange={(event) => setPinQuery(event.target.value)}
            placeholder="Search pins by name or location..."
            className="w-full bg-transparent text-sm text-slate-700 outline-none"
          />
        </div>

        <p className="mt-2 text-xs text-slate-500">Select pins to add them to this collection.</p>
        {pinLoadError && <p role="alert" className="mt-3 text-sm text-red-600">{pinLoadError}</p>}

        <div className="mt-4 grid max-h-64 grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2">
          {filteredPins.map((pin) => {
            const isSelected = selectedPins.includes(pin.key);

            return (
              <button
                key={pin.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedPins((current) =>
                  isSelected ? current.filter((key) => key !== pin.key) : [...current, pin.key]
                )}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? "border-violet-500 bg-violet-50"
                    : "border-slate-200 bg-white hover:border-violet-300"
                }`}
              >
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#1f2757]">{pin.title}</span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {pin.location_name || "No location"}
                  </span>
                </span>
                {isSelected && <Check className="h-5 w-5 shrink-0 text-violet-600" />}
              </button>
            );
          })}

          {filteredPins.length === 0 && (
            <p className="col-span-full py-6 text-center text-sm text-slate-500">
              No pins match your search.
            </p>
          )}
        </div>

        <p className="mt-3 text-sm font-medium text-slate-600">{selectedPins.length} pins selected</p>
      </div>
    );
  }

  function phase3() {
    return (
      <div className="mt-2 grid grid-cols-1 gap-8 md:grid-cols-2">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-[#1f2757]">
            Who can see this collection?
          </legend>

          <div className="flex flex-col gap-3">
            {[
              { value: "public", label: "Public", detail: "Anyone can find and view this collection.", Icon: Globe2 },
              { value: "private", label: "Private", detail: "Only you and collection members can view it.", Icon: LockKeyhole },
            ].map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4"
              >
                <input
                  type="radio"
                  name="collection-visibility"
                  value={option.value}
                  disabled={isBusy || isCollectionAlreadyCreated}
                  checked={visibility === option.value}
                  onChange={() => setVisibility(option.value)}
                  className="mt-1 accent-violet-600"
                />
                <option.Icon className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[#1f2757]">{option.label}</span>
                  <span className="mt-1 block text-xs text-slate-500">{option.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {(!isEditing || canManageMembers) && (
          <div>
            <label
              htmlFor="collection-collaborator-search"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#1f2757]"
            >
              <UserRoundPlus className="h-5 w-5 text-violet-600" aria-hidden="true" />
              Add collaborators
            </label>

            <div className="flex flex-wrap gap-2">
              <input
                id="collection-collaborator-search"
                type="text"
                value={collaboratorQuery}
                onChange={(event) => setCollaboratorQuery(event.target.value)}
                placeholder="Enter username"
                disabled={isBusy}
                className="min-w-36 flex-1 rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm"
              />

              <select
                aria-label="Member role"
                value={memberRole}
                onChange={(event) => setMemberRole(event.target.value)}
                disabled={isBusy}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="collaborator">Collaborator</option>
                <option value="viewer">Viewer</option>
              </select>

              <button
                type="button"
                onClick={isEditing ? handleAddExistingMember : handleQueueMember}
                disabled={isBusy || !collaboratorQuery.trim()}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50"
              >
                {isAddingMember ? "Adding…" : "Add"}
              </button>
            </div>

            {canManageMembers && (
              <div className="mt-3">
                {memberAddError && <p role="alert" className="text-sm text-red-600">{memberAddError}</p>}
                {memberNotice && <p role="status" className="text-sm text-slate-600">{memberNotice}</p>}

                {isLoadingMembers && <p className="text-sm text-slate-500">Loading members…</p>}
                {memberListError && <p role="alert" className="text-sm text-red-600">{memberListError}</p>}

                {!isLoadingMembers && !memberListError && savedMembers.length === 0 && (
                  <p className="text-sm text-slate-500">No members have been added yet.</p>
                )}

                {savedMembers.length > 0 && (
                  <ul className="mt-2 max-h-36 space-y-2 overflow-y-auto">
                    {savedMembers.map(({ user_id: userId, username, role }) => (
                      <li key={userId} className="flex items-center justify-between gap-2 text-sm">
                        <span>{username ?? "Unknown user"}</span>
                        <span className="text-slate-500">{role === "viewer" ? "Viewer" : "Collaborator"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {!isEditing && pendingMembers.length > 0 && (
              <ul className="mt-3 max-h-36 space-y-2 overflow-y-auto">
                {pendingMembers.map(({ username, role }) => (
                  <li key={username} className="flex items-center justify-between gap-2 text-sm">
                    <span>{username} · {role === "viewer" ? "Viewer" : "Collaborator"}</span>
                    <button
                      type="button"
                      disabled={isSaving}
                      aria-label={`Remove ${username} from the list`}
                      onClick={() => setPendingMembers((current) =>
                        current.filter((member) => member.username !== username)
                      )}
                      className="font-semibold text-red-700 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    );
  }

  const renderPhaseContent = () => {
    switch (phase) {
      case 0:
        return phase1();
      case 1:
        return phase2();
      case 2:
        return phase3();
      default:
        return <div>Unknown Phase</div>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NotebookText className="h-6 w-6 text-violin-600" />
            <div className="text-left">
              <h2 className="text-2xl font-bold text-[#1f2757]">
                {isEditing ? "Edit Collection" : "Create New Collection"}
              </h2>
              <p className="text-sm text-slate-500">
                {isEditing ? "Update your collection and pins." : "Create a collection of pins!"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="Close Modal"
            className="rounded-lg-p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4">
          {phases.map((phaseName, index) => (
            <div key={phaseName}>
              <button
                type="button"
                onClick={() => {
                  setSaveError("");
                  setPhase(index);
                }}
                disabled={isBusy || isCollectionAlreadyCreated}
                aria-current={index === phase ? "step" : undefined}
                className="flex w-full flex-col gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                      index === phase ? "bg-violet-600 text-white" : "bg-violet-50 text-slate-400"
                    }`}
                  >
                    {index + 1}
                  </div>
                  <span className={`text-sm font-medium ${index === phase ? "text-violet-700" : "text-slate-400"}`}>
                    {phaseName}
                  </span>
                </div>
                <div className={`h-1 rounded-full ${index === phase ? "bg-violet-600" : "bg-violet-100"}`} />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-6">{renderPhaseContent()}</div>
        {saveError && <p role="alert" className="mt-4 text-sm text-red-600">{saveError}</p>}

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={handleBack}
            disabled={isBusy || isCollectionAlreadyCreated}
            className={`flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white ${phase === 0 ? "invisible" : ""}`}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            hidden={phase === phases.length - 1}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Next
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isBusy}
            hidden={phase !== phases.length - 1}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
          >
            {isSaving
              ? "Saving…"
              : createdCollection
                ? "Retry remaining changes"
                : isEditing
                  ? "Save Changes"
                  : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}