import Badge from "../ui/Badge.jsx";

// Gold "PR": the weight of this set beat the heaviest weight logged so far (R-4).
export default function PRBadge() {
  return (
    <span title="New personal record">
      <Badge tone="gold">PR</Badge>
    </span>
  );
}
