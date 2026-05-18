import { Dumbbell, BookOpen, Droplet, Clock, Target, Flame, Brain, Heart } from "lucide-react";

export const GOAL_ICONS = {
    dumbbell: Dumbbell,
    book: BookOpen,
    droplet: Droplet,
    clock: Clock,
    target: Target,
    flame: Flame,
    brain: Brain,
    heart: Heart,
};

export function GoalIcon({ name, ...props }) {
    const Icon = GOAL_ICONS[name] || Target;
    return <Icon {...props} />;
}

export const ICON_OPTIONS = Object.keys(GOAL_ICONS);
export const COLOR_OPTIONS = ["green", "blue", "purple", "pink"];
