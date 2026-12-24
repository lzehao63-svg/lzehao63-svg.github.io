// VRMSpringBoneJoint from pixiv/three-vrm @ d381848d37a6342b9e4b0c1dc94a91e0d0b95648
// Copyright (c) 2019-2026 pixiv Inc. MIT license, see licenses/three-vrm.txt
import * as THREE from "three";
// three-vrm/packages/three-vrm-springbone/src/utils/getWorldQuaternionLite.ts
const _position = new THREE.Vector3();
const _scale = new THREE.Vector3();
/**
* A replacement of `Object3D.getWorldQuaternion`.
* Extract the world quaternion of an object from its world space matrix, without calling `Object3D.updateWorldMatrix`.
* Use this when you're sure that the world matrix is up-to-date.
*
* @param object The object
* @param out A target quaternion
*/
function getWorldQuaternionLite(object, out) {
	object.matrixWorld.decompose(_position, out, _scale);
	return out;
}
// three-vrm/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts
/**
* The inverse world matrix of each center, shared by every joint that uses the center.
* `matrixWorld` is the world matrix that `inverse` was computed from.
*/
const centerInverseCaches = /* @__PURE__ */ new WeakMap();
const IDENTITY_MATRIX4 = new THREE.Matrix4();
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _worldSpaceInitialRotation = new THREE.Quaternion();
/**
* The initial local matrix in the current world space.
* A temporary variable which is used in `update`.
*/
const _worldSpaceInitialMatrix = new THREE.Matrix4();
/**
* The inverse of {@link _worldSpaceInitialMatrix}.
* A temporary variable which is used in `update`.
*/
const _worldSpaceInitialMatrixInv = new THREE.Matrix4();
/**
* A temporary variable which is used in `update`
*/
const _worldSpacePosition = new THREE.Vector3();
/**
* A temporary variable which is used in `update`
*/
const _nextTail = new THREE.Vector3();
/**
* A class represents a single joint of a spring bone.
* It should be managed by a {@link VRMSpringBoneManager}.
*/
var VRMSpringBoneJoint = class {
	/**
	* The length of the bone in world unit.
	*
	* It's same as local unit length unless there are scale transformations in the world space.
	*
	* Intended to be used by helpers.
	*/
	get worldSpaceBoneLength() {
		return this._worldSpaceBoneLength;
	}
	/**
	* Set of dependencies that need to be updated before this joint.
	*/
	get dependencies() {
		const set = /* @__PURE__ */ new Set();
		const parent = this.bone.parent;
		if (parent) set.add(parent);
		for (let cg = 0; cg < this.colliderGroups.length; cg++) for (let c = 0; c < this.colliderGroups[cg].colliders.length; c++) set.add(this.colliderGroups[cg].colliders[c]);
		return set;
	}
	get center() {
		return this._center;
	}
	set center(center) {
		this._center = center;
	}
	/**
	* Initial state of the position of its child.
	*
	* Intended to be used by helpers.
	*/
	get initialLocalChildPosition() {
		return this._initialLocalChildPosition;
	}
	/**
	* Returns the world matrix of its parent object.
	* Note that it returns a reference to the matrix. Don't mutate this directly!
	*/
	get _parentMatrixWorld() {
		return this.bone.parent ? this.bone.parent.matrixWorld : IDENTITY_MATRIX4;
	}
	/**
	* Create a new VRMSpringBone.
	*
	* @param bone An Object3D that will be attached to this bone
	* @param child An Object3D that will be used as a tail of this spring bone. It can be null when the spring bone is imported from VRM 0.0
	* @param settings Several parameters related to behavior of the spring bone
	* @param colliderGroups Collider groups that will be collided with this spring bone
	*/
	constructor(bone, child, settings = {}, colliderGroups = []) {
		this._currentTail = new THREE.Vector3();
		this._prevTail = new THREE.Vector3();
		this._boneAxis = new THREE.Vector3();
		this._worldSpaceBoneLength = 0;
		this._center = null;
		this._initialLocalMatrix = new THREE.Matrix4();
		this._initialLocalRotation = new THREE.Quaternion();
		this._initialLocalChildPosition = new THREE.Vector3();
		this.bone = bone;
		this.bone.matrixAutoUpdate = false;
		this.child = child;
		this.settings = {
			hitRadius: settings.hitRadius ?? 0,
			stiffness: settings.stiffness ?? 1,
			gravityPower: settings.gravityPower ?? 0,
			gravityDir: settings.gravityDir?.clone() ?? new THREE.Vector3(0, -1, 0),
			dragForce: settings.dragForce ?? .4
		};
		this.limit = null;
		this.colliderGroups = colliderGroups;
	}
	/**
	* Set the initial state of this spring bone.
	* You might want to call {@link VRMSpringBoneManager.setInitState} instead.
	*/
	setInitState() {
		this._initialLocalMatrix.copy(this.bone.matrix);
		this._initialLocalRotation.copy(this.bone.quaternion);
		if (this.child) this._initialLocalChildPosition.copy(this.child.position);
		else this._initialLocalChildPosition.copy(this.bone.position).normalize().multiplyScalar(.07);
		const matrixWorldToCenter = this._getMatrixWorldToCenter();
		this.bone.localToWorld(this._currentTail.copy(this._initialLocalChildPosition)).applyMatrix4(matrixWorldToCenter);
		this._prevTail.copy(this._currentTail);
		this._boneAxis.copy(this._initialLocalChildPosition).normalize();
	}
	/**
	* Reset the state of this bone.
	* You might want to call {@link VRMSpringBoneManager.reset} instead.
	*/
	reset() {
		this.bone.quaternion.copy(this._initialLocalRotation);
		this.bone.updateMatrix();
		this.bone.matrixWorld.multiplyMatrices(this._parentMatrixWorld, this.bone.matrix);
		const matrixWorldToCenter = this._getMatrixWorldToCenter();
		this.bone.localToWorld(this._currentTail.copy(this._initialLocalChildPosition)).applyMatrix4(matrixWorldToCenter);
		this._prevTail.copy(this._currentTail);
	}
	/**
	* Update the state of this bone.
	* You might want to call {@link VRMSpringBoneManager.update} instead.
	*
	* @param delta deltaTime
	*/
	update(delta) {
		if (delta <= 0) return;
		this._calcWorldSpaceBoneLength();
		_worldSpaceInitialMatrix.copy(this._parentMatrixWorld).multiply(this._initialLocalMatrix);
		_worldSpaceInitialMatrixInv.copy(_worldSpaceInitialMatrix).invert();
		_worldSpacePosition.setFromMatrixPosition(this.bone.matrixWorld);
		if (this.limit) {
			if (this.bone.parent) getWorldQuaternionLite(this.bone.parent, _worldSpaceInitialRotation);
			else _worldSpaceInitialRotation.identity();
			_worldSpaceInitialRotation.multiply(this._initialLocalRotation).normalize();
			this.limit.internalPrecalcRotation(_worldSpaceInitialRotation, this._boneAxis);
		}
		const worldSpaceBoneAxis = _v3B.copy(this._boneAxis).transformDirection(_worldSpaceInitialMatrix);
		_nextTail.copy(this._currentTail).add(_v3A.subVectors(this._currentTail, this._prevTail).multiplyScalar(1 - this.settings.dragForce)).applyMatrix4(this._getMatrixCenterToWorld()).addScaledVector(worldSpaceBoneAxis, this.settings.stiffness * delta).addScaledVector(this.settings.gravityDir, this.settings.gravityPower * delta);
		_nextTail.sub(_worldSpacePosition).normalize();
		this.limit?.calculateLimit(_nextTail);
		_nextTail.multiplyScalar(this._worldSpaceBoneLength).add(_worldSpacePosition);
		this._collision(_nextTail);
		this._prevTail.copy(this._currentTail);
		this._currentTail.copy(_nextTail).applyMatrix4(this._getMatrixWorldToCenter());
		this.bone.quaternion.setFromUnitVectors(this._boneAxis, _v3A.copy(_nextTail).applyMatrix4(_worldSpaceInitialMatrixInv).normalize()).premultiply(this._initialLocalRotation);
		this.bone.updateMatrix();
		this.bone.matrixWorld.multiplyMatrices(this._parentMatrixWorld, this.bone.matrix);
	}
	/**
	* Do collision math against every colliders attached to this bone.
	*
	* @param tail The tail you want to process
	*/
	_collision(tail) {
		for (let cg = 0; cg < this.colliderGroups.length; cg++) for (let c = 0; c < this.colliderGroups[cg].colliders.length; c++) {
			const collider = this.colliderGroups[cg].colliders[c];
			const dist = collider.shape.calculateCollision(collider.colliderMatrix, tail, this.settings.hitRadius, _v3A);
			if (dist < 0) {
				tail.addScaledVector(_v3A, -dist);
				tail.sub(_worldSpacePosition).normalize();
				this.limit?.calculateLimit(tail);
				tail.multiplyScalar(this._worldSpaceBoneLength).add(_worldSpacePosition);
			}
		}
	}
	/**
	* Calculate the {@link _worldSpaceBoneLength}.
	* Intended to be used in {@link update}.
	*/
	_calcWorldSpaceBoneLength() {
		_v3A.setFromMatrixPosition(this.bone.matrixWorld);
		if (this.child) _v3B.setFromMatrixPosition(this.child.matrixWorld);
		else {
			_v3B.copy(this._initialLocalChildPosition);
			_v3B.applyMatrix4(this.bone.matrixWorld);
		}
		this._worldSpaceBoneLength = _v3A.sub(_v3B).length();
	}
	/**
	* Create a matrix that converts center space into world space.
	*/
	_getMatrixCenterToWorld() {
		return this._center ? this._center.matrixWorld : IDENTITY_MATRIX4;
	}
	/**
	* Create a matrix that converts world space into center space.
	*/
	_getMatrixWorldToCenter() {
		const center = this._center;
		if (center == null) return IDENTITY_MATRIX4;
		let cache = centerInverseCaches.get(center);
		if (cache == null) {
			cache = {
				matrixWorld: center.matrixWorld.clone(),
				inverse: center.matrixWorld.clone().invert()
			};
			centerInverseCaches.set(center, cache);
		} else if (!cache.matrixWorld.equals(center.matrixWorld)) {
			cache.matrixWorld.copy(center.matrixWorld);
			cache.inverse.copy(center.matrixWorld).invert();
		}
		return cache.inverse;
	}
};
export { VRMSpringBoneJoint };
