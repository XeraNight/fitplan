import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import RoutineBuilder from "../components/routines/RoutineBuilder.jsx";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Modal from "../components/ui/Modal.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { getRoutine } from "../api/routinesApi.js";
import { useAsync } from "../hooks/useAsync.js";
import { useRoutines } from "../hooks/useRoutines.js";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges.js";
import styles from "./RoutineEditorPage.module.css";

// /routines/new and /routines/:id/edit
export default function RoutineEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { create, update } = useRoutines();
  const existing = useAsync(() => (id ? getRoutine(id) : Promise.resolve(null)), [id]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [changed, setChanged] = useState(false);
  const { blocker, allowLeaving } = useUnsavedChanges(changed);

  const save = async (dto) => {
    setSaving(true);
    setSaveError(null);
    try {
      if (id) await update(id, dto);
      else await create(dto);
      allowLeaving();
      const notice = `Routine "${dto.name}" ${id ? "updated" : "created"}`;
      navigate("/routines", { state: { notice } });
    } catch (err) {
      setSaveError(err);
      setSaving(false);
    }
  };

  return (
    <AppShell title={id ? "Edit routine" : "New routine"} backTo="/routines">
      <ErrorMessage error={existing.error} onRetry={existing.reload} />
      {existing.loading ? (
        <Spinner />
      ) : (
        !existing.error && (
          <div className={styles.editor}>
            <ErrorMessage error={saveError} />
            <RoutineBuilder
              initial={existing.data}
              saving={saving}
              onSave={save}
              onChanged={setChanged}
            />
          </div>
        )
      )}
      {blocker.state === "blocked" && (
        <Modal
          title="Leave without saving?"
          onClose={blocker.reset}
          footer={
            <>
              <Button variant="danger" full onClick={blocker.proceed}>
                Leave
              </Button>
              <Button variant="secondary" full onClick={blocker.reset}>
                Keep editing
              </Button>
            </>
          }
        >
          <p className={styles.question}>The changes in this routine are not saved yet.</p>
        </Modal>
      )}
    </AppShell>
  );
}
