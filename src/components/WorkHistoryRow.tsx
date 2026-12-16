// components/WorkHistoryRow.tsx
import SharpAvatar from "@/components/SharpAvatar";

interface WorkHistoryRowProps {
  company: string;
  logo: string;
  role: string;
  years: string;
  level: number;
}

export default function WorkHistoryRow({
  company,
  logo,
  role,
  years,
  level,
}: WorkHistoryRowProps) {
  return (
    <div className="flex gap-3 p-3 border border-ff7-border bg-gradient-to-b from-ff7-panel to-ff7-blue">
      {/* Logo */}
      <div className="flex h-14 w-14 items-center justify-center bg-white">
        <SharpAvatar
          src={logo}
          alt={company}
          size={48}
          fit="contain"
          bordered={false}
        />
      </div>

      {/* Character */}
      <SharpAvatar
        src="/cloud.jpg"
        alt="Character"
        size={56}
        bordered={false}
      />

      {/* Main */}
      <div className="flex-1 text-white text-sm">
        <div className="flex justify-between">
          <div>
            <p className="font-bold">Alexander Mak</p>
            <p className="text-green-400">LV {level}</p>
          </div>

          <div className="border border-ff7-border px-2 text-xs w-50 h-15 flex flex-col justify-center">
            <p>{role}</p>
            <p>{years}</p>
          </div>
        </div>

        <div className="mt-1 border border-ff7-border px-2 py-0.5">
          {company}
        </div>
      </div>
    </div>
  );
}
