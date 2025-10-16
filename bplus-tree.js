// B+ Tree implementation for efficient event storage and retrieval

class BPlusTreeNode {
    constructor(isLeaf = false) {
        this.keys = [];
        this.children = [];
        this.isLeaf = isLeaf;
        this.next = null; // For leaf nodes, pointer to next leaf
        this.parent = null;
    }
}

class BPlusTree {
    constructor(order = 3) {
        this.root = new BPlusTreeNode(true);
        this.order = order;
        this.minKeys = Math.ceil(order / 2) - 1;
    }

    // Insert a key-value pair
    insert(key, value) {
        let node = this.root;
        
        // Traverse to the appropriate leaf node
        while (!node.isLeaf) {
            let i = 0;
            while (i < node.keys.length && key >= node.keys[i]) {
                i++;
            }
            node = node.children[i];
        }
        
        // Insert into leaf node
        this.insertIntoLeaf(node, key, value);
        
        // Split if necessary
        if (node.keys.length > this.order - 1) {
            this.splitLeafNode(node);
        }
    }

    // Insert into leaf node
    insertIntoLeaf(node, key, value) {
        let i = 0;
        while (i < node.keys.length && key > node.keys[i]) {
            i++;
        }
        
        node.keys.splice(i, 0, key);
        node.children.splice(i, 0, value);
    }

    // Split a leaf node
    splitLeafNode(node) {
        const mid = Math.floor(node.keys.length / 2);
        const newLeaf = new BPlusTreeNode(true);
        
        // Move half the keys and values to the new leaf
        newLeaf.keys = node.keys.splice(mid);
        newLeaf.children = node.children.splice(mid);
        
        // Update next pointers
        newLeaf.next = node.next;
        node.next = newLeaf;
        newLeaf.parent = node.parent;
        
        // Insert the new leaf into the parent
        if (node.parent) {
            this.insertIntoParent(node, newLeaf.keys[0], newLeaf);
        } else {
            // Create new root
            const newRoot = new BPlusTreeNode(false);
            newRoot.keys = [newLeaf.keys[0]];
            newRoot.children = [node, newLeaf];
            node.parent = newRoot;
            newLeaf.parent = newRoot;
            this.root = newRoot;
        }
    }

    // Insert into parent node after split
    insertIntoParent(leftNode, key, rightNode) {
        const parent = leftNode.parent;
        let i = 0;
        
        while (i < parent.keys.length && key > parent.keys[i]) {
            i++;
        }
        
        parent.keys.splice(i, 0, key);
        parent.children.splice(i + 1, 0, rightNode);
        rightNode.parent = parent;
        
        // Split parent if necessary
        if (parent.keys.length > this.order - 1) {
            this.splitInternalNode(parent);
        }
    }

    // Split an internal node
    splitInternalNode(node) {
        const mid = Math.floor(node.keys.length / 2);
        const newInternal = new BPlusTreeNode(false);
        const promoteKey = node.keys[mid];
        
        // Move keys and children to new internal node
        newInternal.keys = node.keys.splice(mid + 1);
        newInternal.children = node.children.splice(mid + 1);
        
        // Update parent pointers for moved children
        newInternal.children.forEach(child => {
            child.parent = newInternal;
        });
        
        // Insert into parent
        if (node.parent) {
            this.insertIntoParent(node, promoteKey, newInternal);
        } else {
            // Create new root
            const newRoot = new BPlusTreeNode(false);
            newRoot.keys = [promoteKey];
            newRoot.children = [node, newInternal];
            node.parent = newRoot;
            newInternal.parent = newRoot;
            this.root = newRoot;
        }
    }

    // Search for events in a range
    searchRange(startKey, endKey) {
        const results = [];
        let node = this.findLeafNode(startKey);
        
        while (node) {
            for (let i = 0; i < node.keys.length; i++) {
                const key = node.keys[i];
                if (key >= startKey && key <= endKey) {
                    results.push({
                        key: key,
                        value: node.children[i]
                    });
                } else if (key > endKey) {
                    return results;
                }
            }
            node = node.next;
        }
        
        return results;
    }

    // Find the leaf node for a given key
    findLeafNode(key) {
        let node = this.root;
        
        while (!node.isLeaf) {
            let i = 0;
            while (i < node.keys.length && key >= node.keys[i]) {
                i++;
            }
            node = node.children[i];
        }
        
        return node;
    }

    // Get all events (for debugging and full listing)
    getAllEvents() {
        const events = [];
        let node = this.findLeftmostLeaf();
        
        while (node) {
            for (let i = 0; i < node.keys.length; i++) {
                events.push({
                    key: node.keys[i],
                    value: node.children[i]
                });
            }
            node = node.next;
        }
        
        return events;
    }

    // Find the leftmost leaf node
    findLeftmostLeaf() {
        let node = this.root;
        
        while (!node.isLeaf) {
            node = node.children[0];
        }
        
        return node;
    }

    // Delete a key
    delete(key) {
        let node = this.findLeafNode(key);
        const index = node.keys.indexOf(key);
        
        if (index !== -1) {
            node.keys.splice(index, 1);
            const value = node.children.splice(index, 1)[0];
            
            // Handle underflow (simplified)
            if (node.keys.length < this.minKeys && node.parent) {
                this.handleUnderflow(node);
            }
            
            return value;
        }
        
        return null;
    }

    // Handle underflow in nodes (simplified)
    handleUnderflow(node) {
        // Simplified implementation - in production, you'd handle redistribution and merging
        console.log('Underflow handled for node');
    }
}

// Create a global B+ Tree instance for events
const eventTree = new BPlusTree(4);