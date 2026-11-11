import Group from "../models/Group.js";
export const createGroup = async (req, res) => {
    try {
        const { name, description, members = [] } = req.body;
        // 1. Validate group name
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "A valid group name is required",
            });
        }
        // 2. Validate description
        if (
            description !== undefined &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                message: "Description must be a string",
            });
        }
        // 3. Validate members array
        if (!Array.isArray(members)) {
            return res.status(400).json({
                message: "Members must be an array",
            });
        }
        // 4. Validate each participant
        for (const member of members) {
            if (
                !member ||
                typeof member !== "object" ||
                typeof member.name !== "string" ||
                !member.name.trim()
            ) {
                return res.status(400).json({
                    message: "Every participant must have a valid name",
                });
            }
        }
        // 5. Get authenticated creator
        const creatorId = req.user._id;
        // 6. Construct participant records
        const groupMembers = [
            {
                name: req.user.username,
                user: null,
                role: "admin",
            },
            ...members.map((member) => ({
                name: member.name.trim(),
                user: null,
                role: "member",
            })),
        ];
        // 7. Create GroupSplit document
        const group = await Group.create({
            name: name.trim(),
            description: description?.trim(),
            type: "group",
            createdBy: creatorId,
            members: groupMembers,
        });
        // 8. Send response
        return res.status(201).json({
            message: "Group created successfully",
            group,
        });
    } catch (error) {
        console.error("Create group error:", error);
        return res.status(500).json({
            message: "Something went wrong while creating the group",
        });
    }
};
export const getGroups = async (req, res) => {
    try {
        const groups = await Group.find({
            createdBy: req.user._id,
            type: "group"
        }).sort({ updatedAt: -1 });

        return res.status(200).json({
            message: "Groups fetched successfully",
            groups
        });
    } catch (error) {
        console.error("Get groups error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching groups"
        });
    }
};